// SUB-01 original game masterplan. Metres in a fixed local coordinate system.
// Geometry only; never an ownership grant, cost quotation or real building approval.
export const SUB01 = Object.freeze({
 id:"SUB-01",version:1,region:"Suburban",name:"Community Park",
 field:Object.freeze({playingLength:100,inGoalLength:10,width:68,exclusionX:82,exclusionZ:56}),
 clubhouse:Object.freeze({x:-43,z:73,w:26,d:12,h:3.5}),
 homeChange:Object.freeze({x:-15,z:73,w:12,d:10,h:3.2}),
 awayChange:Object.freeze({x:0,z:73,w:12,d:10,h:3.2}),
 equipment:Object.freeze({x:17,z:73,w:8,d:8,h:3.1}),
 parking:Object.freeze({x:60,z:83,columns:15,rows:2,bayWidth:2.7,bayDepth:5.5,aisle:6,width:42.5,depth:17}),
 lights:Object.freeze([[-73,-59],[73,-59],[-73,59],[73,59]].map(([x,z])=>Object.freeze({x:x!,z:z!,height:12}))),
 future:Object.freeze([
  {id:"training",x:-124,z:-70,w:26,d:18,h:9},
  {id:"medical",x:-124,z:0,w:20,d:15,h:7},
  {id:"transport",x:-124,z:70,w:23,d:16,h:7},
  {id:"hotel",x:-50,z:-102,w:23,d:17,h:15},
  {id:"merchandise",x:50,z:-102,w:19,d:14,h:7},
  {id:"club",x:124,z:-70,w:27,d:19,h:10},
  {id:"franchise-hq",x:124,z:0,w:27,d:18,h:12}
 ].map(site=>Object.freeze(site)))
});
export type Sub01Footprint={x:number;z:number;w:number;d:number};
export function outsideProtectedField(site:Sub01Footprint):boolean {
 return Math.abs(site.x)-site.w/2>=SUB01.field.exclusionX||Math.abs(site.z)-site.d/2>=SUB01.field.exclusionZ;
}
export const SUB01_STARTER_COUNTS=Object.freeze({
 clubhouse_with_joint_canteen:1,home_change_room:1,away_change_room:1,garage_sized_storage_shed:1,
 car_parking_spaces:SUB01.parking.columns*SUB01.parking.rows,rugby_league_field:1,small_level_floodlights:SUB01.lights.length
});
export const SUB01_PREVIEW_OWNED=["stadium","clubhouse","equipment"] as const;
