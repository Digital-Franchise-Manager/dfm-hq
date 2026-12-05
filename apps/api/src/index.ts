export interface AuthenticatedPrincipal {
  userId: string;
}

export type AuthenticateRequest = (
  request: Request
) => Promise<AuthenticatedPrincipal | null>;

function respond(requestId: string, status: number, body: object, allow?: string): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "private, no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
    "Vary": "Authorization",
    "X-Request-Id": requestId
  });
  if (allow) headers.set("Allow", allow);
  return new Response(JSON.stringify(body), { status, headers });
}

export function createAuthenticatedApiHandler(
  authenticate: AuthenticateRequest
): (request: Request) => Promise<Response> {
  return async (request: Request): Promise<Response> => {
    const requestId = crypto.randomUUID();
    const url = new URL(request.url);
    if (url.pathname !== "/api/v1/profile") {
      return respond(requestId, 404, { error: { code: "NOT_FOUND" }, request_id: requestId });
    }
    if (request.method !== "GET") {
      return respond(requestId, 405, { error: { code: "METHOD_NOT_ALLOWED" }, request_id: requestId }, "GET");
    }
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) {
      return respond(requestId, 403, { error: { code: "FORBIDDEN" }, request_id: requestId });
    }

    let principal: AuthenticatedPrincipal | null;
    try {
      principal = await authenticate(request);
    } catch {
      return respond(requestId, 503, { error: { code: "AUTH_UNAVAILABLE" }, request_id: requestId });
    }
    if (!principal?.userId) {
      return respond(requestId, 401, { error: { code: "UNAUTHORIZED" }, request_id: requestId });
    }

    // This endpoint identifies the current session only. It does not claim to
    // return a persisted gameplay profile, ownership, or privileged roles.
    return respond(requestId, 200, { data: { user_id: principal.userId }, request_id: requestId });
  };
}
