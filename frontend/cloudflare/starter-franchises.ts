import { parseStarterFranchise } from "../../packages/contracts/src/starter-franchise";
import type { FranchiseOutcome, FranchiseRepository } from "../../apps/api/src/starter-franchises";
import { getSupabaseUrl } from "./supabase-session";
import type { SupabaseAuthEnv } from "./supabase-session";

export function createSupabaseFranchiseRepository(env: SupabaseAuthEnv): FranchiseRepository {
  async function rpc(request: Request, operation: string, body: object): Promise<FranchiseOutcome> {
    const token = request.headers.get("Authorization");
    if (!token) throw new Error("No caller session");
    const response = await fetch(getSupabaseUrl(env) + "/rest/v1/rpc/" + operation, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
      headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: token, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const result: unknown = await response.json();
    if (!response.ok) {
      const code = result && typeof result === "object" && "code" in result ? result.code : null;
      if (code === "DF409" || code === "23505") return { kind: "conflict" };
      if (code === "22023") return { kind: "invalid" };
      throw new Error("Franchise storage unavailable");
    }
    if (result === null && operation === "dfm_get_starter_franchise") return { kind: "missing" };
    const checked = parseStarterFranchise(result);
    if (!checked) throw new Error("Invalid starter franchise response");
    return { kind: "found", value: checked };
  }
  return {
    read: (request, id) => rpc(request, "dfm_get_starter_franchise", { p_franchise_id: id }),
    create: (request, key, identity) => rpc(request, "dfm_create_starter_franchise", {
      p_onboarding_key: key,
      p_primary_name: identity.primary_name, p_secondary_name: identity.secondary_name,
      p_abbreviated_name: identity.abbreviated_name,
      p_primary_colour: identity.primary_colour, p_secondary_colour: identity.secondary_colour,
      p_region: identity.region, p_mascot: identity.mascot, p_logo: identity.logo
    })
  };
}
