import {describe,it,expect} from "vitest";
import {SUB01,SUB01_STARTER_COUNTS,outsideProtectedField,SUB01_PREVIEW_OWNED} from "../../frontend/src/dfm/franchise-hq/sub01-layout";
describe("fixed Grassroots SUB-01 masterplan",()=>{
 it("matches canonical starter quantities and has no unowned starter facilities",()=>{
 expect(SUB01_STARTER_COUNTS).toEqual({clubhouse_with_joint_canteen:1,home_change_room:1,away_change_room:1,garage_sized_storage_shed:1,car_parking_spaces:30,rugby_league_field:1,small_level_floodlights:4});
 expect(SUB01_PREVIEW_OWNED).toEqual(["stadium","clubhouse","equipment"]);
 expect(SUB01.field.playingLength+SUB01.field.inGoalLength*2).toBe(120);
 });
 it("keeps fixed starter and reserved footprints outside protected playing area",()=>{
 const footprints=[SUB01.clubhouse,SUB01.homeChange,SUB01.awayChange,SUB01.equipment,{...SUB01.parking,w:SUB01.parking.width,d:SUB01.parking.depth},...SUB01.future,...SUB01.lights.map(p=>({...p,w:1,d:1}))];
 expect(footprints.every(outsideProtectedField)).toBe(true);
 for(let i=0;i<footprints.length;i++)for(let j=i+1;j<footprints.length;j++){const a=footprints[i]!,b=footprints[j]!;expect(Math.abs(a.x-b.x)>=(a.w+b.w)/2||Math.abs(a.z-b.z)>=(a.d+b.d)/2).toBe(true);}
 expect(Object.isFrozen(SUB01)).toBe(true);expect(Object.isFrozen(SUB01.clubhouse)).toBe(true);
 });
});
