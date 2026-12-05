// Authenticates a user session with Supabase Auth using only the publishable
// key. Never trust request-supplied IDs or user-editable metadata.
export interface SupabaseAuthEnv {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
}

export function getSupabaseUrl(env: SupabaseAuthEnv): string {
  const url = (env.SUPABASE_URL ?? "").replace(/\/$/, "");
  if (!/^https:\/\/[a-z0-9.-]+$/i.test(url) || !env.SUPABASE_ANON_KEY) {
    throw new Error("Supabase Auth is not configured");
  }
  return url;
}

export async function authenticateSupabaseSession(request: Request, env: SupabaseAuthEnv) {
  const token = request.headers.get("Authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token || token.length > 8192) return null;
  const response = await fetch(getSupabaseUrl(env) + "/auth/v1/user", {
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(5000),
    redirect: "error"
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error("Supabase Auth is unavailable");
  const user: unknown = await response.json();
  if (typeof user !== "object" || user === null || !("id" in user) ||
      typeof user.id !== "string" ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(user.id)) {
    throw new Error("Supabase Auth returned an invalid user");
  }
  return { userId: user.id };
}
