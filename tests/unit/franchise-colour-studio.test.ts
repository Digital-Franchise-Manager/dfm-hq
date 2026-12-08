import {describe,it,expect} from "vitest";
import {FRANCHISE_COLOURS,COLOUR_FAMILIES,SPORTING_PALETTES,COLOUR_ROLES,isHexColour,normaliseHexColour,colourContrast,readableInk} from "../../frontend/src/dfm/franchise-hq/colour-studio";
import {initialFranchiseDraft,validateFranchiseDraft,franchisePayload} from "../../frontend/src/dfm/franchise-hq/identity-policy";
describe("franchise colour studio",()=>{
 it("preserves the owner's 27 main colours in their specified order",()=>{
  expect(FRANCHISE_COLOURS.slice(0,27).map(c=>c.name)).toEqual(["Purple","Dark Purple","Burgundy","Dark Red","Blood Red","Red","Pink","Baby Pink","Light Orange","Dark Orange","Monaro Yellow","Yellow","Fluoro Yellow","Lime","Green","Emerald Green","Forrest Green","Midnight Blue","Navy Blue","Ocean Blue","Sapphire Blue","Sky Blue","Gun Metal Grey","Grey","Cream","White","Black"]);
  expect(FRANCHISE_COLOURS).toHaveLength(48);
  expect(new Set(FRANCHISE_COLOURS.map(c=>c.hex)).size).toBe(48);
  expect(FRANCHISE_COLOURS.slice(27).map(c=>c.name)).toEqual(["Aqua","Turquoise","Dark Turquoise","Teal","Deep Teal","Cyan","Seafoam","Mint Green","Jade Green","Olive Green","Fluoro Green","Maroon","Crimson","Coral","Magenta","Lavender","Royal Blue","Electric Blue","Gold","Silver","Copper"]);
  expect(FRANCHISE_COLOURS.every(c=>isHexColour(c.hex))).toBe(true);
 });
 it("provides 96 distinct named colours in 12 families",()=>{
  const entries=COLOUR_FAMILIES.flatMap(f=>f.colours.map(c=>({name:c.name,hex:c.hex})));
  expect(COLOUR_FAMILIES).toHaveLength(12);expect(entries).toHaveLength(96);
  expect(new Set(entries.map(c=>c.hex)).size).toBe(96);
  expect(entries.every(c=>isHexColour(c.hex)&&c.name.length>0)).toBe(true);
 });
 it("provides valid sporting presets for all four slots",()=>{
  expect(SPORTING_PALETTES).toHaveLength(12);
  for(const preset of SPORTING_PALETTES){
    const draft={...initialFranchiseDraft,...preset.colours,primary_name:"Test",secondary_name:"Club"};
    expect(validateFranchiseDraft(draft)).toEqual([]);
    expect(franchisePayload(draft).primary_colour).toBe(preset.colours.primary_colour);
    expect(Object.keys(preset.colours)).toEqual(COLOUR_ROLES.map(r=>r.key));
  }
 });
 it("accepts custom HEX without accepting CSS expressions",()=>{
  expect(normaliseHexColour("  a1b2c3 ")).toBe("#A1B2C3");
  expect(normaliseHexColour("#abcdef")).toBe("#ABCDEF");
  for(const value of ["red","#123","#12345678","url(https://invalid.example)","##123456",""])expect(normaliseHexColour(value)).toBeNull();
 });
 it("computes contrast and readable black or white ink",()=>{
  expect(colourContrast("#000000","#FFFFFF")).toBeCloseTo(21);
  expect(colourContrast("#FFFFFF","#FFFFFF")).toBe(1);
  expect(readableInk("#000000")).toBe("#FFFFFF");
  expect(readableInk("#FFFFFF")).toBe("#000000");
  expect(()=>colourContrast("invalid","#FFFFFF")).toThrow();
 });
});
