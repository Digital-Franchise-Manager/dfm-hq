import { supabase, supabaseBrowserConfig } from "../../utils/supabaseClient";
import { franchisePayload, parseCreationResult, type FranchiseDraft } from "./identity-policy";
import { verifiedIdentityMatches } from "../auth/account-policy";

// Default-off build flag; a UI safeguard, not an authorisation boundary.
export const franchiseCreationEnabled = import.meta.env.VITE_DFM_FRANCHISE_CREATE_ENABLED === "true";
export type OwnedFranchise={id:string;primary_name:string;secondary_name:string;abbreviated_name:string;created_at:string};
async function authenticatedRequest(expectedId:string,path:string,body?:unknown,signal?:AbortSignal) {
  if(!supabase || !supabaseBrowserConfig) throw new Error("Franchise service not configured");
  const {data,error}=await supabase.auth.getSession();
  if(error || !data.session || data.session.user.id!==expectedId) throw new Error("Session changed");
  const token=data.session.access_token;
  const verified=await supabase.auth.getUser(token);
  if(verified.error || !verifiedIdentityMatches(expectedId,verified.data.user)) throw new Error("Session not verified");
  // Pin the verified token to the request rather than reading a potentially switched SDK session.
  const response=await fetch(new URL(path,supabaseBrowserConfig.url),{
    method:body===undefined?"GET":"POST",
    headers:{apikey:supabaseBrowserConfig.key,Authorization:"Bearer "+token,Accept:"application/json",...(body===undefined?{}:{"Content-Type":"application/json"})},
    ...(body===undefined?{}:{body:JSON.stringify(body)}),credentials:"omit",cache:"no-store",redirect:"error",...(signal?{signal}:{})
  });
  if(!response.ok) throw new Error("Franchise service unavailable or request denied");
  return response.json() as Promise<unknown>;
}
export async function readOwnedFranchise(expectedId:string,signal?:AbortSignal):Promise<OwnedFranchise|null> {
  const query=new URLSearchParams({select:"id,primary_name,secondary_name,abbreviated_name,created_at",user_id:"eq."+expectedId,limit:"2"});
  const value=await authenticatedRequest(expectedId,"/rest/v1/franchises?"+query.toString(),undefined,signal);
  if(!Array.isArray(value)||value.length>1) throw new Error("Unexpected ownership result");
  if(!value.length) return null;
  const row=value[0] as Partial<OwnedFranchise>;
  if(!row || !["id","primary_name","secondary_name","abbreviated_name","created_at"].every(key=>typeof row[key as keyof OwnedFranchise]==="string")) throw new Error("Invalid franchise record");
  return row as OwnedFranchise;
}
export async function createFranchise(expectedId:string,draft:FranchiseDraft,signal?:AbortSignal) {
  if(!franchiseCreationEnabled) throw new Error("Creation is disabled in this environment");
  return parseCreationResult(await authenticatedRequest(expectedId,"/rest/v1/rpc/dfm_create_franchise",{p_identity:franchisePayload(draft)},signal));
}
