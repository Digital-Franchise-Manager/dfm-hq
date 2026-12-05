import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../../frontend/cloudflare/worker";

const origin = "https://dfm.invalid";
const url = origin + "/api/v1/franchises";
const userId = "10000000-0000-4000-8000-000000000001";
const clubId = "20000000-0000-4000-8000-000000000001";
const key = "30000000-0000-4000-8000-000000000001";
const env = {
  ASSETS: { fetch: async () => new Response("asset") },
  SUPABASE_URL: "https://supabase.test",
  SUPABASE_ANON_KEY: "publishable-key",
  SUPABASE_SERVICE_ROLE_KEY: "must-not-be-forwarded"
};
const identity = {
  primary_name: "Synthetic Harbour", secondary_name: "Falcons", abbreviated_name: "SHF",
  primary_colour: "#173753", secondary_colour: "#ffdb52", region: "NSW", mascot: "falcon", logo: "shield"
};
const state = { ...identity, id: clubId, venue: { tier: "community-ground", grid_width: 24, grid_height: 16 },
  wallet: { unit: "DFM_CREDIT", balance: 1000 }, progression: { level: 1, xp: 0 } };
const post = (data = JSON.stringify(identity)) => new Request(url, { method: "POST",
  headers: { Authorization: "Bearer session", "Idempotency-Key": key, "Content-Type": "application/json" },
  body: data });
function remote(data?: Response) {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ id: userId }));
  if (data) fetch.mockResolvedValueOnce(data);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
afterEach(() => vi.unstubAllGlobals());

describe("starter franchise through the Cloudflare Worker", () => {
  it("forwards the validated identity and caller session to exactly one transactional RPC", async () => {
    const fetch = remote(Response.json(state));
    const result = await worker.fetch(post(), env);
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({ data: state });
    expect(fetch).toHaveBeenCalledTimes(2);
    const [rpcUrl, rpcOptions] = fetch.mock.calls[1] ?? [];
    expect(rpcUrl).toBe("https://supabase.test/rest/v1/rpc/dfm_create_starter_franchise");
    expect(rpcOptions.headers).toMatchObject({ apikey: "publishable-key", Authorization: "Bearer session" });
    expect(JSON.parse(rpcOptions.body)).toEqual(Object.fromEntries([
      ["p_onboarding_key", key], ...Object.entries(identity).map(([field, value]) => ["p_" + field, value])
    ]));
  });

  it("rejects extra state and large bodies without invoking persistence", async () => {
    for (const [body, expected] of [
      [JSON.stringify({ ...identity, balance: 10000000 }), 400],
      [JSON.stringify({ ...identity, primary_name: "x".repeat(4100) }), 413]
    ] as const) {
      const fetch = remote();
      expect((await worker.fetch(post(body), env)).status).toBe(expected);
      expect(fetch).toHaveBeenCalledTimes(1);
    }
  });

  it("does not disclose an absent or unrelated club and maps duplicate onboarding to conflict", async () => {
    const fetch = remote(Response.json(null));
    const result = await worker.fetch(new Request(url + "/" + clubId,
      { headers: { Authorization: "Bearer session" } }), env);
    expect(result.status).toBe(404);
    expect(JSON.parse(fetch.mock.calls[1]?.[1].body)).toEqual({ p_franchise_id: clubId });

    remote(Response.json({ code: "DF409", message: "private database detail" }, { status: 400 }));
    const conflict = await worker.fetch(post(), env);
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({ error: { code: "FRANCHISE_EXISTS" } });
  });

  it("rejects unsigned calls and does not pass through invalid upstream records", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await worker.fetch(new Request(url), env)).status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
    remote(Response.json({ id: clubId, raw_owner: userId }));
    const unavailable = await worker.fetch(post(), env);
    expect(unavailable.status).toBe(503);
    expect(await unavailable.json()).toMatchObject({ error: { code: "FRANCHISE_UNAVAILABLE" } });
  });
});
