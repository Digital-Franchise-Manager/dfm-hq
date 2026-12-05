import { describe, expect, it, vi } from "vitest";
import { createAuthenticatedApiHandler } from "../../apps/api/src/index";

const endpoint = "https://dfm.invalid/api/v1/profile";

describe("authenticated session profile API", () => {
  it("returns only the verified principal with a correlation ID and no caching", async () => {
    const handler = createAuthenticatedApiHandler(async () => ({ userId: "verified-user" }));
    const response = await handler(new Request(endpoint + "?user_id=another-user"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    const requestId = response.headers.get("X-Request-Id");
    expect(requestId).toBeTruthy();
    expect(await response.json()).toEqual({ data: { user_id: "verified-user" }, request_id: requestId });
  });

  it("distinguishes an unsigned request from an auth outage", async () => {
    const request = new Request(endpoint);
    expect((await createAuthenticatedApiHandler(async () => null)(request)).status).toBe(401);
    expect((await createAuthenticatedApiHandler(async () => { throw Error("down"); })(request)).status).toBe(503);
  });

  it("rejects unknown routes, methods and cross-origin calls before authentication", async () => {
    const auth = vi.fn();
    const handler = createAuthenticatedApiHandler(auth);
    expect((await handler(new Request("https://dfm.invalid/api/v1/unknown"))).status).toBe(404);
    const method = await handler(new Request(endpoint, { method: "POST" }));
    expect(method.status).toBe(405);
    expect(method.headers.get("Allow")).toBe("GET");
    expect((await handler(new Request(endpoint, { headers: { Origin: "https://other.invalid" } }))).status).toBe(403);
    expect(auth).not.toHaveBeenCalled();
  });
});
