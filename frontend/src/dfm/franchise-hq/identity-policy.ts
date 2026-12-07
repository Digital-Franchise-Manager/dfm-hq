import { REGIONS, type Region } from "./development-model";

export type FranchiseDraft = {
  primary_name:string; secondary_name:string;
  primary_colour:string; secondary_colour:string; tertiary_colour:string; accent_colour:string;
  region:Region;
};
export const initialFranchiseDraft:FranchiseDraft = {
  primary_name:"",secondary_name:"",
  primary_colour:"#153B56",secondary_colour:"#F4D35E",tertiary_colour:"",accent_colour:"",region:"Suburban"
};
export const IDENTITY_KEYS = ["primary_name","secondary_name","primary_colour","secondary_colour","tertiary_colour","accent_colour","region"] as const;
// Display helper only; persisted initials are derived by the database.
export function franchiseInitials(primary:string,secondary:string):string {
  const initials=[primary,secondary].map(name=>Array.from(name.trim())[0]??"");
  return initials.every(letter=>/^\p{L}$/u.test(letter)) ? initials.map(letter=>Array.from(letter.toUpperCase())[0]).join("") : "";
}
export function validateFranchiseDraft(input:FranchiseDraft):string[] {
  const errors:string[]=[];
  for(const name of [input.primary_name,input.secondary_name]) {
    const length=Array.from(name.trim()).length;
    if(length<2 || length>40 || /[\u0000-\u001f\u007f-\u009f<>]/.test(name)) errors.push("Club names must contain 2–40 characters without markup or control characters.");
  }
  if(!/^\p{L}/u.test(input.primary_name.trim()) || !/^\p{L}/u.test(input.secondary_name.trim())) errors.push("Both franchise names must begin with a letter.");
  if(!REGIONS.includes(input.region)) errors.push("Select a supported region.");
  for(const colour of [input.primary_colour,input.secondary_colour]) if(!/^#[0-9a-f]{6}$/i.test(colour)) errors.push("Choose valid primary and secondary colours.");
  for(const colour of [input.tertiary_colour,input.accent_colour]) if(colour!=="" && !/^#[0-9a-f]{6}$/i.test(colour)) errors.push("Choose valid optional colours or leave them blank.");
  if(input.primary_colour.toUpperCase()===input.secondary_colour.toUpperCase()) errors.push("Primary and secondary colours must differ.");
  return [...new Set(errors)];
}
export function franchisePayload(input:FranchiseDraft) {
  if(validateFranchiseDraft(input).length) throw new Error("Invalid franchise identity");
  return {
    primary_name:input.primary_name.trim(),secondary_name:input.secondary_name.trim(),
    primary_colour:input.primary_colour.toUpperCase(),secondary_colour:input.secondary_colour.toUpperCase(),
    tertiary_colour:input.tertiary_colour ? input.tertiary_colour.toUpperCase() : null,
    accent_colour:input.accent_colour ? input.accent_colour.toUpperCase() : null,
    region:input.region
  };
}
export type CreationResult={franchise_id:string;created:boolean};
export function parseCreationResult(value:unknown):CreationResult {
  if(!value || typeof value!=="object") throw new Error("Unverified creation result");
  const row=value as Partial<CreationResult>;
  if(typeof row.franchise_id!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(row.franchise_id) || typeof row.created!=="boolean") throw new Error("Unverified creation result");
  return {franchise_id:row.franchise_id,created:row.created};
}
