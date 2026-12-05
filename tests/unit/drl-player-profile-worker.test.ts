import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../../frontend/cloudflare/worker";

const env = {
  ASSETS: { fetch: async () => new Response("asset") },
  SUPABASE_URL: "https://supabase.test",
  SUPABASE_ANON_KEY: "publishable-test-key",
  SUPABASE_SERVICE_ROLE_KEY: "server-test-key"
};
const row = {
  drl_player_id: 1, first_name: "Test", last_name: "Player",
  appearances: 0, tries: null, try_assists: null, points: null, tackles: null,
  tackle_efficiency: 75.5, metres_gained: null, line_breaks: null,
  errors: null, penalties_conceded: null, storage_object_path: null, photo_alt: null
};
const url = "https://dfm.test/api/v1/nrl/players?season=2026";
const testUserId = "11111111-2222-4333-8444-555555555555";
const req = () => new Request(url, { headers: { Authorization: "Bearer test-session" } });
function mockUpstream(rpc: Response) {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ id: testUserId }))
    .mockResolvedValueOnce(rpc);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
afterEach(() => vi.unstubAllGlobals());

describe("DRL player profile Worker contract", () => {
  it("rejects unsigned requests without calling Supabase", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const response = await worker.fetch(new Request(url), env);
    expect(response.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("routes the legacy player feed to the same authenticated handler", async () => {
    mockUpstream(Response.json([]));
    const response = await worker.fetch(
      new Request(url.replace("/api/v1/nrl/", "/api/drl/nrl/"), {
        headers: { Authorization: "Bearer test-session" }
      }), env
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ players: [] });
  });

  it("dispatches the versioned profile route through Supabase Auth, never the service key", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({
      id: testUserId, email: "synthetic@example.invalid", user_metadata: { role: "ceo" }
    }));
    vi.stubGlobal("fetch", fetch);
    const response = await worker.fetch(new Request("https://dfm.test/api/v1/profile", {
      headers: { Authorization: "Bearer test-session" }
    }), env);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ data: { user_id: testUserId } });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("https://supabase.test/auth/v1/user",
      expect.objectContaining({
        headers: { apikey: "publishable-test-key", Authorization: "Bearer test-session" }
      }));
  });

  it("preserves zero and nulls and supplies explicit fallbacks for older RPC versions", async () => {
    mockUpstream(Response.json([row]));
    const response = await worker.fetch(req(), env);
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(await response.json()).toMatchObject({
      season: 2026, source_status: "connected",
      players: [{
        drl_player_id: 1, team_name: null, career_appearances: null,
        achievement_cards: [], photo_url: null,
        stats: { appearances: 0, tries: null, tackle_efficiency: 75.5 }
      }]
    });
  });

  it("passes through verified career information and accepts an empty result", async () => {
    mockUpstream(Response.json([{
      ...row, current_club_name: "Synthetic Club", career_appearances: 50,
      achievement_cards: ["gold"], current_squad_id: 10
    }]));
    const result = await (await worker.fetch(req(), env)).json();
    expect(result.players[0]).toMatchObject({
      team_name: "Synthetic Club", career_appearances: 50, achievement_cards: ["gold"]
    });
    expect(result.players[0]).not.toHaveProperty("current_squad_id");
    mockUpstream(Response.json([]));
    expect(await (await worker.fetch(req(), env)).json()).toMatchObject({ players: [] });
  });

  it("fails safely on malformed results before requesting any signed media", async () => {
    for (const rpc of [
      new Response("<html>not JSON</html>"),
      Response.json({ players: [] }),
      Response.json([{ ...row, first_name: null }]),
      Response.json([{ ...row, points: "12", storage_object_path: "sample.jpg" }]),
      Response.json([{ ...row, tries: undefined }]),
      Response.json([{ ...row, career_appearances: -1 }]),
      Response.json([{ ...row, achievement_cards: [42] }]),
      Response.json([row, row])
    ]) {
      const fetch = mockUpstream(rpc);
      const response = await worker.fetch(req(), env);
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: "Player service unavailable" });
      expect(fetch).toHaveBeenCalledTimes(2);
    }
  });
});
