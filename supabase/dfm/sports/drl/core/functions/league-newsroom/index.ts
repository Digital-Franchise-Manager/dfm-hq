import { createClient } from "npm:@supabase/supabase-js@2.119.0";

type Mode = "classic" | "draft";
type Action = "list_leagues" | "list_news";

const allowedOrigins = new Set([
  "https://digitalfranchisemanager.com",
  "https://www.digitalfranchisemanager.com",
  "https://drl.digitalfranchisemanager.com",
  "http://localhost:5173"
]);

function responseHeaders(origin: string | null): Headers {
  const headers = new Headers({
    "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json"
  });
  if (origin && allowedOrigins.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

function json(body: unknown, status: number, headers: Headers): Response {
  return new Response(JSON.stringify(body), { status, headers });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  const headers = responseHeaders(origin);

  if (origin && !allowedOrigins.has(origin)) {
    return json({ error: "Origin not allowed" }, 403, headers);
  }
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, headers);

  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return json({ error: "Authentication required" }, 401, headers);

  let payload: { mode?: Mode; action?: Action; leagueId?: string };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid request body" }, 400, headers);
  }

  const mode = payload.mode;
  const action = payload.action;
  if ((mode !== "classic" && mode !== "draft") ||
      (action !== "list_leagues" && action !== "list_news")) {
    return json({ error: "Unsupported newsroom request" }, 400, headers);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY");
  if (!supabaseUrl || !serviceKey) {
    return json({ error: "Newsroom service is not configured" }, 503, headers);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Invalid or expired session" }, 401, headers);

  const prefix = mode === "classic" ? "dfm_drl_classic" : "dfm_drl_draft";
  const rpcName = action === "list_leagues"
    ? `${prefix}_list_member_leagues`
    : `${prefix}_list_news`;

  const args: Record<string, unknown> = { p_user_id: authData.user.id };
  if (action === "list_news") {
    if (!payload.leagueId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.leagueId)) {
      return json({ error: "A valid league selection is required" }, 400, headers);
    }
    args.p_league_id = payload.leagueId;
    args.p_limit = 25;
  }

  const { data, error } = await admin.rpc(rpcName, args);
  if (error) {
    const denied = error.code === "42501";
    return json({ error: denied ? "You do not have access to this league" : "Unable to load league newsroom data" }, denied ? 403 : 500, headers);
  }

  return action === "list_leagues"
    ? json({ leagues: data ?? [] }, 200, headers)
    : json({ articles: data ?? [] }, 200, headers);
});
