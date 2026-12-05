import { isFranchiseUuid, parseStarterIdentity } from "@dfm/contracts";
import type { StarterFranchise, StarterIdentity } from "@dfm/contracts";

export type FranchiseOutcome =
  | { kind: "found"; value: StarterFranchise }
  | { kind: "missing" | "conflict" | "invalid" };
export interface FranchiseRepository {
  read(request: Request, franchiseId: string | null): Promise<FranchiseOutcome>;
  create(request: Request, key: string, identity: StarterIdentity): Promise<FranchiseOutcome>;
}

export class InvalidStarterRequest extends Error {
  constructor(public status: 400 | 413 | 415, public code: string) { super(code); }
}

export async function readStarterRequest(request: Request) {
  if (request.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    throw new InvalidStarterRequest(415, "JSON_REQUIRED");
  }
  const key = request.headers.get("Idempotency-Key");
  if (!isFranchiseUuid(key)) throw new InvalidStarterRequest(400, "INVALID_IDEMPOTENCY_KEY");
  if (Number(request.headers.get("Content-Length")) > 4096) throw new InvalidStarterRequest(413, "BODY_TOO_LARGE");

  const reader = request.body?.getReader();
  if (!reader) throw new InvalidStarterRequest(400, "INVALID_IDENTITY");
  let size = 0;
  let body = "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) {
        void reader.cancel().catch(() => undefined);
        throw new InvalidStarterRequest(413, "BODY_TOO_LARGE");
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    const identity = parseStarterIdentity(JSON.parse(body));
    if (!identity) throw new InvalidStarterRequest(400, "INVALID_IDENTITY");
    return { key, identity };
  } catch (error) {
    if (error instanceof InvalidStarterRequest) throw error;
    throw new InvalidStarterRequest(400, "INVALID_IDENTITY");
  } finally {
    reader.releaseLock();
  }
}
