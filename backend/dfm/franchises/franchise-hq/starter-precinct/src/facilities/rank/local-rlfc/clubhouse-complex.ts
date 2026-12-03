import * as THREE from "three";

/**
 * One connected clubhouse building, modelled from the supplied floor plan.
 * Plan orientation: Administration Office + Home Change Room at the north end;
 * Canteen across the centre; Storage Shed + Away Change Room at the south end.
 */
export function createClubhouseComplex(group:THREE.Group){
 const W=32,D=42,H=4.2,halfW=W/2,halfD=D/2;
 const floor=new THREE.MeshStandardMaterial({color:0xaaa99f,roughness:.94});
 const outer=new THREE.MeshStandardMaterial({color:0xc9c8bc,roughness:.88});
 const inner=new THREE.MeshStandardMaterial({color:0xb8b8ad,roughness:.9});
 const roof=new THREE.MeshStandardMaterial({color:0x303832,roughness:.82});
 const roofLight=new THREE.MeshStandardMaterial({color:0x424a43,roughness:.84});
 const trim=new THREE.MeshStandardMaterial({color:0x171d19,roughness:.72});
 const glass=new THREE.MeshStandardMaterial({color:0x5d7e83,roughness:.25,metalness:.12});
 const door=new THREE.MeshStandardMaterial({color:0x354139,roughness:.7});
 const accent=new THREE.MeshStandardMaterial({color:0x8acb32,roughness:.6});
 const add=(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material,shadow=true)=>{
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=shadow;mesh.receiveShadow=true;group.add(mesh);return mesh;
 };
 // Continuous concrete floor and connected outer shell.
 add(W,.25,D,0,.125,0,floor,false);
 add(W,H,.55,0,H/2,-halfD,outer);
 add(W,H,.55,0,H/2,halfD,outer);
 add(.55,H,D,-halfW,H/2,0,outer);
 // Field-facing front wall is built around three openings: two team-room doors and a broad canteen servery window.
 for(const [z1,z2] of [[-halfD,-15.2],[-12.8,-3.8],[3.8,12.8],[15.2,halfD]]){
  add(.55,H,z2-z1,halfW,H/2,(z1+z2)/2,outer);
 }
 // Canteen servery is a commercial roller-shutter serving hatch, not a glazed window.
 // Solid sill and header define the opening; side guides and a rolled shutter barrel
 // make the roller-door mechanism visible from the front elevation.
 add(.58,1.05,7.6,halfW,.525,0,outer);
 add(.58,.72,7.6,halfW,3.84,0,outer);
 const shutterMetal=new THREE.MeshStandardMaterial({color:0x9da6a1,metalness:.72,roughness:.34});
 const shutterDark=new THREE.MeshStandardMaterial({color:0x39433e,metalness:.48,roughness:.48});
 // Side guide channels and bottom rail.
 add(.18,2.15,.22,halfW+.36,2.18,-3.72,shutterDark,false);
 add(.18,2.15,.22,halfW+.36,2.18,3.72,shutterDark,false);
 add(.18,.16,7.55,halfW+.38,1.62,0,shutterDark,false);
 // Shutter curtain is raised above the serving aperture, leaving the servery open.
 // Horizontal slats and the rolled barrel are visible immediately above the opening.
 for(let n=0;n<9;n++){
  const slat=add(.075,.105,7.18,halfW+.43,2.95+n*.075,0,shutterMetal,false);
  slat.position.x=halfW+.43;
 }
 const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,7.35,16),shutterDark);
 barrel.rotation.x=Math.PI/2;barrel.position.set(halfW+.43,3.72,0);group.add(barrel);
 // Counter ledge at the bottom of the open serving hatch.
 add(.72,.16,7.65,halfW+.56,1.58,0,trim,false);
 add(.78,.12,7.82,halfW+.58,1.48,0,accent,false);
 // Individual front doors for the home and away change rooms, left and right of the canteen window.
 for(const z of [-14,14]){
  add(.18,2.85,1.8,halfW+.31,1.425,z,trim,false);
  add(.12,2.55,1.48,halfW+.42,1.275,z,door,false);
  add(.12,.14,1.95,halfW+.42,2.82,z,trim,false);
  add(.06,.12,.07,halfW+.5,1.25,z-.48,accent,false);
  add(.05,.72,.32,halfW+.5,2.0,z,glass,false);
 }
 // Internal room divisions. Door-sized gaps are deliberately retained.
 const partition=(x:number,z:number,w:number,d:number)=>add(w,H-.15,d,x,(H-.15)/2,z,inner);
 // Across width, the centre canteen is the full-width middle room.
 partition(0,-8,W-1,.35);
 partition(0,8,W-1,.35);
 // Split the two end zones into left/right rooms with connecting door openings.
 partition(0,-18.25,.35,4.5);
 partition(0,-9.75,.35,4.5);
 partition(0,9.75,.35,4.5);
 partition(0,18.25,.35,4.5);
 // Roofs are separate connected roof planes, so the room arrangement reads clearly from above.
 const roofPanel=(label:string,x:number,z:number,w:number,d:number,material:THREE.Material)=>{
  // Room-name plates are raised above the finished roof so the floor-plan zones
  // remain identifiable in the top-down planning view.
  const labelY=x===0?6.98:5.82;\n  add(w*.72,.12,d*.34,x,labelY,z,material);
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext("2d");if(ctx){ctx.fillStyle="#202820";ctx.fillRect(0,0,512,256);ctx.fillStyle="#91d43b";ctx.fillRect(0,0,18,256);ctx.fillStyle="#ffffff";ctx.font="bold 42px Arial";ctx.textAlign="center";ctx.textBaseline="middle";const words=label.split(" ");words.forEach((word,i)=>ctx.fillText(word,270,128+(i-(words.length-1)/2)*50));}
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(w*.72,Math.min(d*.42,5)),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
  sign.rotation.x=-Math.PI/2;sign.position.set(x,H+.57,z);group.add(sign);
 };
 roofPanel("ADMINISTRATION OFFICE",-8,-14,15.3,13,roofLight);
 roofPanel("HOME CHANGE ROOM",8,-14,15.3,13,roofLight);
 roofPanel("CANTEEN",0,0,31.4,15.5,roof);
 roofPanel("STORAGE SHED",-8,14,15.3,13,roofLight);
 roofPanel("AWAY CHANGE ROOM",8,14,15.3,13,roofLight);
 // Continuous pitched clubhouse roof: two insulated metal roof planes meet at a
 // raised ridge, with generous eaves covering the complete connected building.
 const roofMetal=new THREE.MeshStandardMaterial({color:0x26332d,metalness:.42,roughness:.62});
 const roofUnderside=new THREE.MeshStandardMaterial({color:0x4b554d,roughness:.82});
 const roofHalf=16.9,roofAngle=Math.atan2(2.35,roofHalf),roofLength=43.8;
 const roofLeft=new THREE.Mesh(new THREE.BoxGeometry(roofHalf,.42,roofLength),roofMetal);
 roofLeft.position.set(-8.45,5.55,0);roofLeft.rotation.z=roofAngle;roofLeft.castShadow=true;roofLeft.receiveShadow=true;group.add(roofLeft);
 const roofRight=new THREE.Mesh(new THREE.BoxGeometry(roofHalf,.42,roofLength),roofMetal);
 roofRight.position.set(8.45,5.55,0);roofRight.rotation.z=-roofAngle;roofRight.castShadow=true;roofRight.receiveShadow=true;group.add(roofRight);
 // Ridge cap, eave gutters and downpipes.
 add(.72,.48,44.1,0,6.75,0,trim);
 add(.22,.24,44.2,-16.9,4.55,0,roofUnderside);
 add(.22,.24,44.2,16.9,4.55,0,roofUnderside);
 for(const x of [-16.95,16.95])for(const z of [-20.8,20.8]){
  const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,4.35,8),trim);
  pipe.position.set(x,2.2,z);pipe.castShadow=true;group.add(pipe);
 }
 // Small fascia-mounted roof signage identifies the building from aerial view.
 add(10,.22,.5,0,6.95,-20.6,accent,false);

 // Main external entrance doors and frames; each door is placed on its room's outside elevation.
 const entrance=(x:number,z:number,side:"x"|"z")=>{
  if(side==="x"){add(.18,2.65,1.8,x,1.35,z,trim);add(.22,2.4,1.5,x+(x<0?.13:-.13),1.25,z,door);}
  else{add(1.8,2.65,.18,x,1.35,z,trim);add(1.5,2.4,.22,x,1.25,z+(z<0?.13:-.13),door);}
 };
 entrance(-halfW,-14,"x");
 entrance(halfW,-14,"x");
 entrance(-halfW,14,"x");
 entrance(halfW,14,"x");
 // Canteen front is a service window, not an entrance door.
 // Exterior windows for office and team rooms, with dark frames.
 for(const z of [-14,14])for(const x of [-8,8]){
  const wx=x<0?-halfW:halfW;
  if(x<0){add(.16,1.05,3.8,wx,2.65,z,trim,false);add(.12,.78,3.5,wx-.1,2.65,z,glass,false);}
 }
 // Interior door leaves and visible jambs along the canteen connections.
 for(const z of [-14,14]){
  add(.14,2.35,1.35,0,1.18,z,door);
  add(.16,2.55,1.65,0,1.28,z,trim,false);
 }
 // Roof fascia, corner downpipes and a small lime-green entry canopy.
 add(W+.7,.25,.25,0,H-.08,-halfD,trim);
 add(W+.7,.25,.25,0,H-.08,halfD,trim);
 add(5,.28,2.8,-halfW-1.6,3.3,0,accent);
 for(const x of [-halfW-3,-halfW-.2])add(.16,3.25,.16,x,1.62,1.7,trim);
 // Small external lights above the two main entries.
 for(const z of [-14,0,14])add(1.2,.18,.35,-halfW-.22,3.25,z,accent,false);
 group.userData.floorPlan={width:W,depth:D,rooms:["Administration Office","Home Change Room","Canteen","Storage Shed","Away Change Room"]};
}
