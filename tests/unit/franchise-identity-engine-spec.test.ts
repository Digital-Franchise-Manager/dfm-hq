import {describe,expect,it} from "vitest";
import {LOGO_TYPES,IDENTITY_ASSET_SPECS,requiredIdentityAssetRoles,logoRecipeIssues,type LogoDesignRecipe} from "../../packages/contracts/src/identity-engine";
const recipe:LogoDesignRecipe={specVersion:1,logoType:"minimalist",subStyle:"negative-space",artStyle:"modern",typographyStyle:"athletic",badgeShape:"none",badgePattern:null,namePlacement:"integrated",initialsRequested:false,mascotSelected:false,subject:"Mountain",number:null,creativeDirection:"Clean original artwork"};
describe("identity design contract",()=>{
 it("defines all twelve approved logo types and unique sub-styles",()=>{
  expect(LOGO_TYPES.map(t=>t.id)).toEqual(["mascot","wordmark","lettermark","numerical","geometrical","geographical","hybrid","heraldic-crest","heritage-emblem","silhouette","symbolic","minimalist"]);
  for(const t of LOGO_TYPES)expect(new Set(t.subStyles).size).toBe(t.subStyles.length);
 });
 it("defines ten asset roles, eight baseline and two conditional",()=>{
  expect(IDENTITY_ASSET_SPECS).toHaveLength(10);
  const baseline=requiredIdentityAssetRoles(recipe);
  expect(baseline).toHaveLength(8);
  expect(baseline).not.toContain("lettermark");expect(baseline).not.toContain("mascot");
  expect(requiredIdentityAssetRoles({...recipe,logoType:"mascot"})).toContain("mascot");
  expect(requiredIdentityAssetRoles({...recipe,initialsRequested:true,mascotSelected:true})).toHaveLength(10);
 });
 it("requires explicit initials for lettermarks and valid badge options",()=>{
  expect(logoRecipeIssues(recipe)).toEqual([]);
  expect(logoRecipeIssues({...recipe,logoType:"lettermark",subStyle:"interlocking"})).toContain("Lettermark requires an explicit initials request.");
  expect(logoRecipeIssues({...recipe,logoType:"lettermark",subStyle:"interlocking",initialsRequested:true})).toEqual([]);
  expect(logoRecipeIssues({...recipe,badgePattern:"solid"})).not.toEqual([]);
  expect(logoRecipeIssues({...recipe,badgeShape:"shield",badgePattern:"solid"})).toEqual([]);
 });
 it("rejects unsupported sub-styles, invalid numerical designs and excessive direction",()=>{
  expect(logoRecipeIssues({...recipe,subStyle:"invented"})).not.toEqual([]);
  expect(logoRecipeIssues({...recipe,logoType:"numerical",subStyle:"significant-number",number:null})).not.toEqual([]);
  expect(logoRecipeIssues({...recipe,logoType:"numerical",subStyle:"significant-number",number:"27"})).toEqual([]);
  expect(logoRecipeIssues({...recipe,creativeDirection:"x".repeat(501)})).not.toEqual([]);
 });
});
