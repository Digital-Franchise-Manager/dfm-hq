import {describe,it,expect} from "vitest";
import {REGIONS} from "../../frontend/src/dfm/franchise-hq/development-model";
import {PRECINCT_CONCEPTS,precinctsForRegion,selectedPrecinct,PRECINCT_REGISTRATION_RELEASE_READY} from "../../frontend/src/dfm/franchise-hq/precinct-catalogue";
describe("regional precinct registration concepts",()=>{
 it("has exactly three choices per region",()=>{expect(REGIONS).toHaveLength(7);expect(PRECINCT_CONCEPTS).toHaveLength(21);expect(new Set(PRECINCT_CONCEPTS.map(p=>p.id)).size).toBe(21);for(const region of REGIONS){const rows=precinctsForRegion(region);expect(rows).toHaveLength(3);expect(new Set(rows.map(p=>p.scheme)).size).toBe(3);expect(rows.every(p=>p.region===region&&p.status==="design-review")).toBe(true);}});
 it("rejects cross-region, unknown and absent choices",()=>{expect(selectedPrecinct("Suburban","SUB-01")?.id).toBe("SUB-01");expect(selectedPrecinct("Suburban","CBD-01")).toBeUndefined();expect(selectedPrecinct("Suburban",null)).toBeUndefined();expect(selectedPrecinct("Suburban","unknown")).toBeUndefined();});
 it("cannot release unapproved concepts",()=>expect(PRECINCT_REGISTRATION_RELEASE_READY).toBe(false));
});
