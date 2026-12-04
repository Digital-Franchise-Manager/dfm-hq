export const CLUB_RANKS = ["Grassroots Club","Community Club","District Club","Regional Club","State Club","National Club","International Club","Elite Club"] as const;
export type ClubRank = typeof CLUB_RANKS[number];
export const STAFF_LEVELS = ["Local","District","Regional","State","National","International","Elite"] as const;
export type StaffLevel = typeof STAFF_LEVELS[number];
export const ASSET_RANKS = ["Local","District","Regional","State","National","International","Elite"] as const;
export type AssetRank = typeof ASSET_RANKS[number];
export const REGIONS = ["Metro CBD","Inner Urban","Suburban","Coastal","Regional","Rural","Remote"] as const;
export type Region = typeof REGIONS[number];
export const CARPARK_METHODS = ["Surface","Above-ground multi-storey","Underground"] as const;
export type CarparkMethod = typeof CARPARK_METHODS[number];

export const MAX_ASSET_RANK_INDEX_BY_CLUB = [1,2,3,4,5,6,6,6] as const;
export const STAFF_UNLOCK_INDEX_BY_CLUB = [0,1,2,3,4,5,6,6] as const;

export type RegionalCostFactors = {general:number;specialist:number;construction:number;maintenance:number;freight:number;duration:number};
export const REGIONAL_COSTS: Record<Region,RegionalCostFactors> = {
  "Metro CBD":{general:1.15,specialist:1.20,construction:1.30,maintenance:1.20,freight:1.00,duration:1.35},
  "Inner Urban":{general:1.10,specialist:1.12,construction:1.15,maintenance:1.10,freight:1.00,duration:1.20},
  "Suburban":{general:1.00,specialist:1.00,construction:1.00,maintenance:1.00,freight:1.00,duration:1.00},
  "Coastal":{general:1.02,specialist:1.05,construction:1.10,maintenance:1.18,freight:1.02,duration:0.95},
  "Regional":{general:0.97,specialist:1.02,construction:1.05,maintenance:1.05,freight:1.08,duration:0.90},
  "Rural":{general:0.95,specialist:1.05,construction:1.15,maintenance:1.12,freight:1.18,duration:0.85},
  "Remote":{general:1.05,specialist:1.25,construction:1.40,maintenance:1.35,freight:1.45,duration:0.80}
};
const CARPARK_METHOD_FACTOR: Record<CarparkMethod,number> = {"Surface":0.72,"Above-ground multi-storey":1.12,"Underground":1.85};
export function assetRankCostFactor(assetRank:AssetRank):number{return 1+ASSET_RANKS.indexOf(assetRank)*.16;}

export function maximumAssetRank(clubRank:ClubRank):AssetRank{
 const clubIndex=Math.max(0,CLUB_RANKS.indexOf(clubRank));
 const maxAssetRankIndex=MAX_ASSET_RANK_INDEX_BY_CLUB[clubIndex] ?? 1;
 return ASSET_RANKS[maxAssetRankIndex] ?? "District";
}
export function isAssetRankEligible(clubRank:ClubRank,assetRank:AssetRank):boolean{
 return ASSET_RANKS.indexOf(assetRank)<=(MAX_ASSET_RANK_INDEX_BY_CLUB[CLUB_RANKS.indexOf(clubRank)] ?? 1);
}
export function highestRecruitableStaffLevel(clubRank:ClubRank):StaffLevel{
 const clubIndex=Math.max(0,CLUB_RANKS.indexOf(clubRank));
 const staffLevelIndex=STAFF_UNLOCK_INDEX_BY_CLUB[clubIndex] ?? 0;
 return STAFF_LEVELS[staffLevelIndex] ?? "Local";
}
export function calculateEmploymentCost(baseSalary:number,region:Region,staffType:"General"|"Specialist",allowances=0):number{
 const factor=staffType==="General"?REGIONAL_COSTS[region].general:REGIONAL_COSTS[region].specialist;
 return Math.max(0,baseSalary)*factor+Math.max(0,allowances);
}
export function calculateCarparkCosts(input:{method:CarparkMethod;levels:1|2|3|4;capacity:number;region:Region;assetRank:AssetRank;baseCost:number}){
 const factors=REGIONAL_COSTS[input.region];
 const capacityFactor=Math.max(.65,input.capacity/120);
 const floorFactor=input.method==="Surface"?1:1+Math.max(0,input.levels-1)*.22;
 const siteFactor=input.method==="Underground"?(input.region==="Metro CBD"?1.22:1.12):1;
 const rankFactor=assetRankCostFactor(input.assetRank);
 const construction=input.baseCost*capacityFactor*CARPARK_METHOD_FACTOR[input.method]*factors.construction*factors.freight*floorFactor*siteFactor*rankFactor;
 const maintenanceRate=input.method==="Underground"?.045:.025;
 return {cost:construction,annualMaintenance:construction*maintenanceRate*factors.maintenance,capacity:input.capacity};
}
export function estimateOnSiteConstructionDays(baseDays:number,region:Region):number{
 return Math.max(1,Math.ceil(baseDays*REGIONAL_COSTS[region].duration));
}
export function calculateWorkforceCommercialImpact(input:{workers:number;days:number;averageDailySpend:number;captureRate:number;operatingCostRate:number}){
 const spend=Math.max(0,input.workers)*Math.max(0,input.days)*Math.max(0,input.averageDailySpend);
 const grossCaptured=spend*Math.min(1,Math.max(0,input.captureRate));
 const operatingCosts=grossCaptured*Math.min(1,Math.max(0,input.operatingCostRate));
 return {grossCaptured,operatingCosts,netContribution:grossCaptured-operatingCosts};
}
export function calculateAssetAnnualOperatingCost(input:{wages:number;utilities:number;insurance:number;supplies:number;maintenance:number}){
 return Math.max(0,input.wages)+Math.max(0,input.utilities)+Math.max(0,input.insurance)+Math.max(0,input.supplies)+Math.max(0,input.maintenance);
}
export function calculatePromotionEligibility(input:{clubRank:ClubRank;categoryScores:Record<"sporting"|"infrastructure"|"commercial"|"financial"|"staffing"|"community",number>;minimumCategoryScore:number;minimumTotalScore:number;mandatoryConditionsMet:boolean}){
 const values=Object.values(input.categoryScores);
 const total=values.reduce((sum,value)=>sum+Math.max(0,value),0);
 const categoriesMet=values.every(value=>value>=input.minimumCategoryScore);
 const eligible=input.clubRank!=="Elite Club"&&categoriesMet&&total>=input.minimumTotalScore&&input.mandatoryConditionsMet;
 return {totalScore:total,categoriesMet,mandatoryConditionsMet:input.mandatoryConditionsMet,eligible};
}
export type SiteBounds={minX:number;maxX:number;minZ:number;maxZ:number};
export function validatePrecinctPlacement(input:{candidate:SiteBounds;land:SiteBounds;obstacles:SiteBounds[];keepOutZones:SiteBounds[];clearance?:number}){
 const overlaps=(a:SiteBounds,b:SiteBounds,clearance=0)=>a.minX-clearance<b.maxX&&a.maxX+clearance>b.minX&&a.minZ-clearance<b.maxZ&&a.maxZ+clearance>b.minZ;
 const within=input.candidate.minX>=input.land.minX&&input.candidate.maxX<=input.land.maxX&&input.candidate.minZ>=input.land.minZ&&input.candidate.maxZ<=input.land.maxZ;
 if(!within)return {valid:false,reason:"Outside precinct boundary"};
 if(input.keepOutZones.some(zone=>overlaps(input.candidate,zone)))return {valid:false,reason:"Blocks protected road, walkway or emergency access"};
 if(input.obstacles.some(zone=>overlaps(input.candidate,zone,input.clearance??.35)))return {valid:false,reason:"Overlaps an existing asset or required clearance"};
 return {valid:true,reason:"Placement passes geometric checks"};
}
