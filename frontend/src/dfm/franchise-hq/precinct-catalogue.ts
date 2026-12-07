import { REGIONS, type Region } from "./development-model";

export type PrecinctConcept = Readonly<{id:string;region:Region;name:string;description:string;scheme:number;status:"design-review"}>;
const concepts:Record<Region,readonly [string,string,string][]>={
 "Metro CBD":[["CBD-01","City Central","Compact central block"],["CBD-02","Metropolitan Quarter","Corner-block access"],["CBD-03","Urban Riverside","Waterfront-facing site"]],
 "Inner Urban":[["URB-01","Heritage Grounds","Established neighbourhood"],["URB-02","Urban Junction","Street junction access"],["URB-03","Inner City Park","Parkland frontage"]],
 "Suburban":[["SUB-01","Community Park","Traditional sporting reserve"],["SUB-02","Suburban Reserve","Linear suburban site"],["SUB-03","Garden Precinct","Landscaped surroundings"]],
 "Coastal":[["CST-01","Oceanfront Grounds","Coastal outlook"],["CST-02","Harbour Precinct","Harbour-side concept"],["CST-03","Coastal Reserve","Sheltered coastal setting"]],
 "Regional":[["REG-01","Regional Sporting Park","Open regional reserve"],["REG-02","Valley Grounds","Valley landscape"],["REG-03","Regional Gateway","Town-edge setting"]],
 "Rural":[["RUR-01","Country Showgrounds","Country sporting reserve"],["RUR-02","Farmland Reserve","Agricultural surroundings"],["RUR-03","Highland Grounds","Elevated countryside"]],
 "Remote":[["REM-01","Outback Sporting Reserve","Red-earth environment"],["REM-02","Remote Community Grounds","Isolated community setting"],["REM-03","Northern Wilderness","Remote tropical environment"]]
};
export const PRECINCT_CONCEPTS:readonly PrecinctConcept[]=Object.freeze(REGIONS.flatMap(region=>concepts[region].map(([id,name,description],scheme)=>Object.freeze({id,region,name,description,scheme,status:"design-review" as const}))));
export const precinctsForRegion=(region:Region)=>PRECINCT_CONCEPTS.filter(p=>p.region===region);
export const selectedPrecinct=(region:Region,id:string|null)=>precinctsForRegion(region).find(p=>p.id===id);
// No concept may be allocated as a production layout.
export const PRECINCT_REGISTRATION_RELEASE_READY=false;
