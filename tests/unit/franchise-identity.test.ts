import {describe,expect,it} from "vitest";
import {initialFranchiseDraft,franchisePayload,validateFranchiseDraft,parseCreationResult,IDENTITY_KEYS} from "../../frontend/src/dfm/franchise-hq/identity-policy";
const valid={...initialFranchiseDraft,primary_name:" Scone ",secondary_name:"Thoroughbreds",abbreviated_name:"sct"};
describe("franchise identity input",()=>{
 it("normalises and allowlists identity fields only",()=>{
  const payload=franchisePayload({...valid,...{user_id:"forged",regeneration_count:99,primary_logo_url:"https://invalid.example"}});
  expect(Object.keys(payload).sort()).toEqual([...IDENTITY_KEYS].sort());
  expect(payload.primary_name).toBe("Scone");expect(payload.abbreviated_name).toBe("SCT");expect(payload.tertiary_colour).toBeNull();
 });
 it("rejects malformed names, colours, abbreviations and duplicate palette",()=>{
  for(const input of [{...valid,primary_name:"<img>"},{...valid,secondary_name:"a"},{...valid,abbreviated_name:"123"},{...valid,primary_colour:"red"},{...valid,secondary_colour:valid.primary_colour}]) expect(validateFranchiseDraft(input).length).toBeGreaterThan(0);
 });
 it("accepts only valid server creation results",()=>{
  const id="00000000-0000-4000-8000-000000000301";
  expect(parseCreationResult({franchise_id:id,created:false})).toEqual({franchise_id:id,created:false});
  expect(()=>parseCreationResult({franchise_id:"fake",created:true})).toThrow();
  expect(()=>parseCreationResult({franchise_id:id,created:"true"})).toThrow();
 });
});
