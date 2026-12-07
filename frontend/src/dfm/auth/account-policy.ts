// Browser configuration validation, not JWT authentication or authorisation.
export function isBrowserSupabaseKey(key: string): boolean {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;
  try {
    const parts = key.split(".");
    if (parts.length !== 3 || !parts.every(part => /^[A-Za-z0-9_-]+$/.test(part))) return false;
    const base64 = parts[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64)) as {role?: unknown};
    return payload.role === "anon";
  } catch { return false; }
}

export function isSafeAuthOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return !url.username && !url.password && !url.search && !url.hash && url.pathname === "/" &&
      (url.protocol === "https:" || (url.protocol === "http:" && ["localhost","127.0.0.1","[::1]"].includes(url.hostname)));
  } catch { return false; }
}

export function authRedirect(origin: string, kind: "confirmation" | "recovery"): string {
  if (!isSafeAuthOrigin(origin)) throw new Error("Unsafe authentication origin");
  return new URL(kind === "recovery" ? "/auth/reset-password" : "/auth/callback", origin).href;
}

export function passwordMeetsMinimum(value: string): boolean {
  return value.length >= 12 && new TextEncoder().encode(value).length <= 72;
}

export function verifiedIdentityMatches(expected: string, user: {id?: unknown; is_anonymous?: unknown} | null): boolean {
  return !!expected && user?.id === expected && user.is_anonymous !== true;
}

export async function verifyGatewaySession(accessToken: string, expectedId: string, request: typeof fetch = fetch): Promise<boolean> {
  if (!accessToken || !expectedId) return false;
  const response = await request("/api/v1/session", {
    method:"GET", headers:{Authorization:"Bearer " + accessToken},
    cache:"no-store", credentials:"omit", redirect:"error",
    signal:AbortSignal.timeout(10000)
  });
  if (!response.ok) return false;
  const data = await response.json() as {authenticated?:unknown; userId?:unknown};
  return data.authenticated === true && data.userId === expectedId;
}
