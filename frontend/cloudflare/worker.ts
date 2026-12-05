import { createSupabaseFranchiseRepository } from "./starter-franchises";
import { createAuthenticatedApiHandler } from "../../apps/api/src/index";
import { authenticateSupabaseSession, getSupabaseUrl } from "./supabase-session";
import { parsePlayerProfileRows } from "./drl-player-profile-rpc";
import type { PlayerFeed, PlayerProfile } from "../../packages/contracts/src/drl-player-profile";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
}
const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "private, no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Vary": "Authorization"
  }
});
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try { return new URL(origin).origin === new URL(request.url).origin; }
  catch { return false; }
}
function isSafeStoragePath(path: string): boolean {
  const segments = path.split("/");
  return segments.length > 0 && segments.every((segment) =>
    segment.length > 0 && segment !== "." && segment !== ".." &&
    !segment.includes(String.fromCharCode(92)) && !/[\u0000-\u001f]/.test(segment)
  );
}
async function handlePlayerProfiles(request: Request, env: Env): Promise<Response> {
  if (request.method !== "GET") {
    const response = json({ error: "Method not allowed" }, 405);
    response.headers.set("Allow", "GET");
    return response;
  }
  if (!isSameOrigin(request)) return json({ error: "Forbidden" }, 403);
  try {
    if (!await authenticateSupabaseSession(request, env)) return json({ error: "Unauthorized" }, 401);
  } catch { return json({ error: "Authentication service unavailable" }, 503); }
  const supabaseUrl = getSupabaseUrl(env);
  if (!env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Player service unavailable" }, 503);
  const seasonValue = new URL(request.url).searchParams.get("season") ?? "2026";
  if (seasonValue !== "2026") return json({ error: "Season unavailable" }, 400);
  let dataResponse: Response;
  try {
    dataResponse = await fetch(supabaseUrl + "/rest/v1/rpc/drl_nrl_player_profiles_read", {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({ p_season: 2026 }),
      signal: AbortSignal.timeout(5000),
      redirect: "error"
    });
  } catch { return json({ error: "Player service unavailable" }, 503); }
  if (!dataResponse.ok) return json({ error: "Player service unavailable" }, 503);
  let rows: ReturnType<typeof parsePlayerProfileRows>;
  try { rows = parsePlayerProfileRows(await dataResponse.json()); }
  catch { rows = null; }
  if (!rows) return json({ error: "Player service unavailable" }, 503);
  const players = await Promise.all(rows.map(async (row): Promise<PlayerProfile> => {
    let photoUrl: string | null = null;
    const storagePath = row.storage_object_path;
    if (storagePath && isSafeStoragePath(storagePath)) {
      const objectPath = storagePath.split("/").map(encodeURIComponent).join("/");
      try {
        const signedResponse = await fetch(
          supabaseUrl + "/storage/v1/object/sign/drl-player-media/" + objectPath,
          {
            method: "POST",
            headers: {
              apikey: env.SUPABASE_SERVICE_ROLE_KEY,
              Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ expiresIn: 300 }),
            signal: AbortSignal.timeout(5000),
            redirect: "error"
          }
        );
        if (signedResponse.ok) {
          const signed = await signedResponse.json() as { signedURL?: string };
          if (signed.signedURL?.startsWith("/storage/v1/")) photoUrl = supabaseUrl + signed.signedURL;
        }
      } catch { /* A missing media signature never blocks a player profile. */ }
    }
    return {
      drl_player_id: row.drl_player_id, first_name: row.first_name, last_name: row.last_name,
      team_name: row.current_club_name, position: null, photo_url: photoUrl,
      photo_alt: photoUrl ? row.photo_alt : null,
      photo_kind: photoUrl ? "verified_action_photo" : null,
      career_appearances: row.career_appearances,
      achievement_cards: row.achievement_cards,
      stats: row.stats
    };
  }));
  return json({ season: 2026, source_status: "connected", players } satisfies PlayerFeed);
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/drl/nrl/players" || url.pathname === "/api/v1/nrl/players") {
      return handlePlayerProfiles(request, env);
    }
    if (url.pathname === "/api/v1" || url.pathname.startsWith("/api/v1/")) {
      return createAuthenticatedApiHandler(
        (incoming) => authenticateSupabaseSession(incoming, env), createSupabaseFranchiseRepository(env)
      )(request);
    }
    if (url.pathname.startsWith("/api/")) return json({ error: "Not found" }, 404);
    return env.ASSETS.fetch(request);
  }
};
