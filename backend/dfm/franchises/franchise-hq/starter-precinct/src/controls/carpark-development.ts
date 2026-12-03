import * as THREE from "three";

export type CarparkMethod = "Surface" | "Above-ground multi-storey" | "Underground";
export type CarparkRegion = "Metro CBD" | "Inner Urban" | "Suburban" | "Coastal" | "Regional" | "Rural" | "Remote";
export type CarparkAssetRank = "Local" | "District" | "Regional" | "State" | "National" | "International" | "Elite";
export type CarparkProfile = { method: CarparkMethod; levels: 1 | 2 | 3 | 4; capacity: number; region: CarparkRegion; assetRank: CarparkAssetRank };
export const CARPARK_METHODS: CarparkMethod[] = ["Surface","Above-ground multi-storey","Underground"];
export const CARPARK_LEVELS = [1,2,3,4] as const;
export const CARPARK_METHOD_FACTORS: Record<CarparkMethod,number> = {"Surface":0.72,"Above-ground multi-storey":1.12,"Underground":1.85};
export const CARPARK_SITE_NOTES: Record<CarparkRegion,string> = {
  "Metro CBD":"Land scarcity can make underground construction necessary; excavation, rock, groundwater and constrained access require site investigation.",
  "Inner Urban":"Compare underground construction with a compact above-ground structure; access and neighbouring properties may constrain both.",
  "Suburban":"Surface and above-ground multi-storey options are generally worth comparing where land is available.",
  "Coastal":"Assess corrosion exposure, groundwater, drainage and weather-resistant materials.",
  "Regional":"Compare surface capacity with multi-storey options, accounting for local contractors and freight.",
  "Rural":"Larger surface or above-ground structures may be practical where site access and land permit.",
  "Remote":"A large three- or four-level above-ground facility may avoid deep rock excavation, but freight and workforce mobilisation remain material costs."
};
export function estimateCarparkCosts(profile:CarparkProfile,baseCost:number,regionalConstruction:number,freight:number,maintenance:number){
 const capacityFactor=Math.max(.65,profile.capacity/120);
 const floorFactor=profile.method==="Surface"?1:1+Math.max(0,profile.levels-1)*.22;
 const groundFactor=profile.method==="Underground"?(profile.region==="Metro CBD"?1.22:1.12):1;
 const rankFactor=1+["Local","District","Regional","State","National","International","Elite"].indexOf(profile.assetRank)*.16;
 const construction=baseCost*capacityFactor*CARPARK_METHOD_FACTORS[profile.method]*regionalConstruction*freight*floorFactor*groundFactor*rankFactor;
 return {construction,annualMaintenance:construction*(profile.method==="Underground"?.045:.025)*maintenance,capacity:profile.capacity};
}
export function createCarparkStructure(profile:CarparkProfile):THREE.Group{
 const group=new THREE.Group();group.name="Carpark · "+profile.method;group.userData={asset:"carpark",...profile,siteNotes:CARPARK_SITE_NOTES[profile.region]};
 const concrete=new THREE.MeshStandardMaterial({color:0x777f79,roughness:.9});
 const dark=new THREE.MeshStandardMaterial({color:0x343b38,roughness:.95});
 const white=new THREE.MeshStandardMaterial({color:0xe7e9e2,roughness:.8});
 const green=new THREE.MeshStandardMaterial({color:0x83b83e,roughness:.8});
 const glass=new THREE.MeshStandardMaterial({color:0x45666a,roughness:.25,metalness:.2});
 const add=(w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;};
 const bays=(y:number)=>{for(let row=0;row<2;row++)for(let i=0;i<8;i++){const x=-9.1+i*2.6,z=row===0?-4.6:4.6;add(.07,.025,4.2,x,y+.11,z,white);}};
 if(profile.method==="Surface"){
  add(22,.25,18,0,.12,0,dark);bays(.28);
  for(const x of [-9,0,9]){add(.16,5,.16,x,2.7,0,concrete);add(1.1,.22,.5,x,5.3,0,white);}
 }else{
  const levels=profile.method==="Underground"?profile.levels:profile.levels;
  const top=profile.method==="Underground"?0:levels*3.25;
  if(profile.method==="Underground"){
   // Open-front cutaway keeps the basement decks legible in the isometric prototype.
   add(22,.5,18,0,-.35,0,concrete);
   add(.45,levels*3.1,18,-10.8,-levels*1.55,0,concrete);
   add(.45,levels*3.1,18,10.8,-levels*1.55,0,concrete);
   add(22,levels*3.1,.45,0,-levels*1.55,-8.8,concrete);
  }else add(22,.45,18,0,.22,0,dark);
  for(let level=0;level<levels;level++){
   const y=profile.method==="Underground"?-(level+1)*3.1:level*3.25+.45;
   add(22,.28,18,0,y,0,concrete);bays(y+.15);
   for(const x of [-10,0,10])for(const z of [-8,8])add(.35,3,.35,x,y+1.55,z,concrete);
   if(profile.method==="Above-ground multi-storey")for(const x of [-10,10])add(.16,2.3,.16,x,y+1.4,0,glass);
  }
  if(profile.method==="Above-ground multi-storey"){
   add(22,.35,18,0,top+.25,0,concrete);
   for(const x of [-9,9])add(5,.2,4,x,.6,11,green);
  }else{
   // Ramp and retaining apron identify the below-grade vehicle entrance.
   const ramp=add(7,.22,8,7,-.25,13,dark);ramp.rotation.x=-.18;
   add(7,.3,1,7,-.7,9,concrete);
  }
 }
 add(3,.35,.6,0,.55,9.2,green);
 group.scale.setScalar(Math.max(.75,Math.sqrt(profile.capacity/120)));
 return group;
}
