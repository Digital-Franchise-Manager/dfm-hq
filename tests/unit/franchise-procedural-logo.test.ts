import {describe,expect,it} from "vitest";
import {LOGO_TYPES,type LogoDesignRecipe,type LogoDesignInput} from "../../packages/contracts/src/identity-engine";
import {generateProceduralLogo,parseLogoDesign,PROCEDURAL_SUBSTYLES} from "../../backend/dfm/assets/identity/procedural-logo";
const recipe:LogoDesignRecipe={specVersion:1,logoType:"minimalist",subStyle:"negative-space",artStyle:"modern",typographyStyle:"block",badgeShape:"shield",badgePattern:"solid",namePlacement:"integrated",initialsRequested:false,mascotSelected:false,subject:"",number:null,creativeDirection:""};
const input:LogoDesignInput={primaryName:"Scone",secondaryName:"Thoroughbreds",palette:{primary_colour:"#142B50",secondary_colour:"#40E0D0",tertiary_colour:"#FFFFFF",accent_colour:"#FFCC00"},recipe};
const withRecipe=(overrides:Partial<LogoDesignRecipe>)=>({...input,recipe:{...recipe,...overrides}});
describe("DFM procedural logo engine",()=>{
 it("renders all twelve categories and every supported sub-style",()=>{
  const samples=new Set<string>();
  for(const type of LOGO_TYPES){
   for(const subStyle of PROCEDURAL_SUBSTYLES[type.id]){
    const result=generateProceduralLogo(withRecipe({logoType:type.id,subStyle,initialsRequested:type.id==="lettermark",number:type.id==="numerical"?"27":null}),17);
    expect(result.method).toBe("procedural-svg");expect(result.svg).toMatch(/^<svg /);
    expect(result.svg).toContain("Scone");expect(result.svg).toContain("Thoroughbreds");
    expect(result.svg).not.toMatch(/<script|<foreignObject|<image|(?:href|onload)=/i);
    expect(result.svg.length).toBeLessThan(24000);samples.add(result.svg);
   }
  }
  expect(samples.size).toBeGreaterThanOrEqual(12);
 });
 it("is deterministic and changes spatial variation with the seed",()=>{
  expect(generateProceduralLogo(input,1)).toEqual(generateProceduralLogo(input,1));
  expect(generateProceduralLogo(input,1).svg).not.toBe(generateProceduralLogo(input,2).svg);
  for(const seed of [-1,2**32,1.5,NaN])expect(()=>generateProceduralLogo(input,seed)).toThrow();
 });
 it("preserves full names and never auto-creates initials",()=>{
  const svg=generateProceduralLogo(input).svg;
  expect(svg).toContain(">Scone</text>");expect(svg).toContain(">Thoroughbreds</text>");expect(svg).not.toContain(">ST</text>");
  expect(()=>generateProceduralLogo(withRecipe({logoType:"lettermark",subStyle:"stacked"}))).toThrow(/explicit/);
  const letters=generateProceduralLogo(withRecipe({logoType:"lettermark",subStyle:"stacked",initialsRequested:true})).svg;
  expect(letters).toContain(">S</text>");expect(letters).toContain(">T</text>");
  const symbol=generateProceduralLogo(withRecipe({namePlacement:"symbol-only"})).svg;
  expect(symbol).not.toContain(">Scone</text>");expect(symbol).toContain("<title>Scone Thoroughbreds</title>");
 });
 it("validates runtime input and escapes text instead of inserting markup",()=>{
  expect(generateProceduralLogo({...input,primaryName:"Rock & Roll"}).svg).toContain("Rock &amp; Roll");
  for(const raw of [null,{}, {...input,user_id:"forged"}, {...input,primaryName:"<script>"},
   {...input,palette:{...input.palette,primary_colour:'red" onload="x'}},
   {...input,palette:{...input.palette,secondary_colour:input.palette.primary_colour}},
   {...input,recipe:{...recipe,initialsRequested:"true"}}, {...input,recipe:{...recipe,subject:null}},
   {...input,recipe:{...recipe,logoType:"unknown"}}, {...input,recipe:{...recipe,creativeDirection:"<script>"}}]){
   expect(()=>generateProceduralLogo(raw)).toThrow();
  }
  expect(parseLogoDesign({...input,palette:{...input.palette,primary_colour:"#abcdef"}}).palette.primary_colour).toBe("#ABCDEF");
 });
 it("supports original selected subjects and fails closed for unsupported artwork",()=>{
  const mascot=withRecipe({logoType:"mascot",subStyle:"animal",subject:"wolf"});
  const horse=withRecipe({logoType:"mascot",subStyle:"animal",subject:"horse"});
  expect(generateProceduralLogo(mascot).svg).not.toBe(generateProceduralLogo(horse).svg);
  for(const override of [{artStyle:"realistic"},{badgeShape:"custom-crest"},{namePlacement:"surrounding"},{logoType:"wordmark",subStyle:"arched"},
    {logoType:"mascot",subStyle:"animal",subject:"unavailable"},{creativeDirection:"Make a new drawing"}] as Partial<LogoDesignRecipe>[])expect(()=>generateProceduralLogo(withRecipe(override))).toThrow();
 });
 it("accepts all supported badge patterns and shapes without external references",()=>{
  for(const shape of ["shield","european-crest","circle","oval","diamond","hexagon"] as const){
   for(const pattern of ["solid","vertical-split","horizontal-split","diagonal-split","stripes","chevrons","quartered"] as const){
    const svg=generateProceduralLogo(withRecipe({badgeShape:shape,badgePattern:pattern})).svg;
    expect(svg).toContain('clipPath id="dfm-badge"');expect(svg).not.toContain("url(http");
   }
  }
  expect(generateProceduralLogo(withRecipe({badgeShape:"none",badgePattern:null})).svg).not.toContain("<clipPath");
 });
});
