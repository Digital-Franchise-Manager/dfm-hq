import { afterEach, describe, expect, it, vi } from "vitest";
import website from "../../frontend/cloudflare/worker";
import api from "../../apps/api/src/worker";
import legacyApi from "../../apps/api/src/worker.mjs";

const origin = "https://digitalfranchisemanager.com";
const drl = "https://drl.digitalfranchisemanager.com";
const sha = "a".repeat(40);
const apiEnv = () => ({
  ALLOWED_ORIGIN: origin + "," + drl,
  RATE_LIMIT: { limit: vi.fn(async () => ({ success: true })) },
  SUPABASE_URL: "https://example.invalid",
  SUPABASE_PUBLISHABLE_KEY: "synthetic-key",
  DFM_GIT_SHA: sha,
  CF_VERSION_METADATA: { id: "api-version" }
});
const webEnv = () => ({
  ASSETS: { fetch: vi.fn(async (_request: Request) => new Response("assets")) },
  SUPABASE_URL: "", SUPABASE_ANON_KEY: "", SUPABASE_SERVICE_ROLE_KEY: "",
  DFM_GIT_SHA: sha, CF_VERSION_METADATA: { id: "web-version" }
});

afterEach(() => vi.unstubAllGlobals());

describe("DFM Phase 0 gateway", () => {
  it("forwards health through the service binding and reports both versions", async () => {
    const backend = apiEnv();
    const bound = { fetch: vi.fn((request: Request) => api.fetch(request, backend)) };
    const response = await website.fetch(new Request(origin + "/api/v1/health"), { ...webEnv(), DFM_API: bound });
    expect(response.status).toBe(200);
    expect(response.headers.get("X-DFM-Web-Commit")).toBe(sha);
    expect(response.headers.get("X-DFM-Web-Version")).toBe("web-version");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(await response.json()).toMatchObject({ gitCommit: sha, workerVersion: "api-version", authConfigured: true, rateLimitConfigured: true });
    expect(bound.fetch).toHaveBeenCalledOnce();
  });

  it("forwards only approved headers and preserves the verified session response on DRL", async () => {
    const auth = vi.fn(async () => Response.json({ id: "verified-user" }));
    vi.stubGlobal("fetch", auth);
    const bound = { fetch: vi.fn((request: Request) => api.fetch(request, apiEnv())) };
    const response = await website.fetch(new Request(drl + "/api/v1/session", {
      headers: { Origin: drl, Authorization: "Bearer synthetic", Cookie: "private=1", "X-User-ID": "forged", "CF-Connecting-IP": "192.0.2.1" }
    }), { ...webEnv(), DFM_API: bound });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ authenticated: true, userId: "verified-user" });
    const forwarded = bound.fetch.mock.calls[0]?.[0];
    expect(forwarded?.headers.get("Authorization")).toBe("Bearer synthetic");
    expect(forwarded?.headers.get("CF-Connecting-IP")).toBe("192.0.2.1");
    expect(forwarded?.headers.has("Cookie")).toBe(false);
    expect(forwarded?.headers.has("X-User-ID")).toBe(false);
    expect(auth).toHaveBeenCalledOnce();
  });

  it("fails closed for missing service, unknown routes, cross-origin and non-GET", async () => {
    const env = webEnv();
    expect((await website.fetch(new Request(origin + "/api/v1/session"), env)).status).toBe(503);
    expect((await website.fetch(new Request(origin + "/api/v1/other"), env)).status).toBe(404);
    expect((await website.fetch(new Request(origin + "/api"), env)).status).toBe(404);
    expect((await website.fetch(new Request(origin + "/api/v1/health", { headers: { Origin: "https://evil.invalid" } }), env)).status).toBe(403);
    expect((await website.fetch(new Request(origin + "/api/v1/session", { method: "POST" }), env)).status).toBe(405);
    expect(await (await website.fetch(new Request(origin + "/home"), env)).text()).toBe("assets");
    expect(env.ASSETS.fetch).toHaveBeenCalledOnce();
  });

  it("handles backend failure and rejects redirects without leaking details", async () => {
    const request = new Request(origin + "/api/v1/health");
    for (const fetcher of [async () => { throw Error("private"); }, async () => Response.redirect("https://evil.invalid")]) {
      const response = await website.fetch(request, { ...webEnv(), DFM_API: { fetch: fetcher } });
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: "API service unavailable" });
    }
  });

  it("returns unavailable instead of throwing when legacy player configuration is missing", async () => {
    const env = { ...webEnv(), SUPABASE_URL: undefined } as unknown as ReturnType<typeof webEnv>;
    const response = await website.fetch(new Request(origin + "/api/drl/nrl/players", { headers: { Authorization: "Bearer synthetic" } }), env);
    expect(response.status).toBe(503);
  });
});

describe("DFM API authentication and release metadata", () => {
  it("rejects invalid auth, denies foreign origins, and fails closed on missing rate limit", async () => {
    const request = new Request(origin + "/api/v1/session");
    expect((await api.fetch(request, apiEnv())).status).toBe(401);
    expect((await api.fetch(new Request(origin + "/api/v1/session", { headers: { Origin: "https://evil.invalid" } }), apiEnv())).status).toBe(403);
    const { RATE_LIMIT: _limit, ...withoutLimit } = apiEnv();
    expect((await api.fetch(request, withoutLimit)).status).toBe(503);
    const env = apiEnv();
    env.RATE_LIMIT.limit.mockResolvedValue({ success: false });
    expect((await api.fetch(request, env)).status).toBe(429);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 401 })));
    expect((await api.fetch(new Request(origin + "/api/v1/session", { headers: { Authorization: "Bearer invalid" } }), apiEnv())).status).toBe(401);
  });

  it("reports unknown rather than claiming a commit when metadata is absent or invalid", async () => {
    const response = await api.fetch(new Request(origin + "/api/v1/health"), { DFM_GIT_SHA: "invalid" });
    expect(await response.json()).toMatchObject({ gitCommit: null, workerVersion: null, authConfigured: false, rateLimitConfigured: false });
  });

  it("keeps legacy standalone Worker health behaviour compatible", async () => {
    const request = new Request(origin + "/api/v1/health");
    expect(await (await legacyApi.fetch(request, apiEnv())).json()).toEqual(await (await api.fetch(request, apiEnv())).json());
  });
});
