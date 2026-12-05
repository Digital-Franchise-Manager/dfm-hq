import { isFranchiseUuid } from "@dfm/contracts";
import { InvalidStarterRequest, readStarterRequest } from "./starter-franchises";
import type { FranchiseRepository } from "./starter-franchises";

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
  authenticate: AuthenticateRequest,
  franchises?: FranchiseRepository
): (request: Request) => Promise<Response> {
  return async (request: Request): Promise<Response> => {
    const requestId = crypto.randomUUID();
    const url = new URL(request.url);
    const profile = url.pathname === "/api/v1/profile";
    const collection = url.pathname === "/api/v1/franchises";
    const match = url.pathname.match(/^\/api\/v1\/franchises\/([^/]+)$/);
    const franchiseId = match?.[1] ?? null;
    if (!profile && (!franchises || (!collection && !match))) {
      return respond(requestId, 404, { error: { code: "NOT_FOUND" }, request_id: requestId });
    }
    const allow = collection ? "GET, POST" : "GET";
    if (request.method !== "GET" && !(collection && request.method === "POST")) {
      return respond(requestId, 405, { error: { code: "METHOD_NOT_ALLOWED" }, request_id: requestId }, allow);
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

    if (profile) {
      return respond(requestId, 200, { data: { user_id: principal.userId }, request_id: requestId });
    }
    if (!franchises) return respond(requestId, 404, { error: { code: "NOT_FOUND" }, request_id: requestId });
    if (franchiseId !== null && !isFranchiseUuid(franchiseId)) {
      return respond(requestId, 400, { error: { code: "INVALID_FRANCHISE_ID" }, request_id: requestId });
    }
    try {
      const input = request.method === "POST" ? await readStarterRequest(request) : null;
      const result = input
        ? await franchises.create(request, input.key, input.identity)
        : await franchises.read(request, franchiseId);
      if (result.kind === "found") {
        return respond(requestId, 200, { data: result.value, request_id: requestId });
      }
      if (result.kind === "missing") return respond(requestId, 404, { error: { code: "NOT_FOUND" }, request_id: requestId });
      if (result.kind === "conflict") return respond(requestId, 409, { error: { code: "FRANCHISE_EXISTS" }, request_id: requestId });
      return respond(requestId, 400, { error: { code: "INVALID_IDENTITY" }, request_id: requestId });
    } catch (error) {
      if (error instanceof InvalidStarterRequest) {
        return respond(requestId, error.status, { error: { code: error.code }, request_id: requestId });
      }
      return respond(requestId, 503, { error: { code: "FRANCHISE_UNAVAILABLE" }, request_id: requestId });
    }
  };
}
