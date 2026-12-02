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
 add(.55,H,D,halfW,H/2,0,outer);
 // Internal room divisions. Door-sized gaps are deliberately retained.
 const partition=(x:number,z:number,w:number,d:number)=>add(w,H-.15,d,x,(H-.15)/2,z,inner);
 // Across width, the centre canteen is the full-width middle room.
 partition(0,-8,W-1,.35);
 partition(0,8,W-1,.35);
 // Split the two end zones into left/right rooms with connecting door openings.
 partition(-8,-14,.35,12);
 partition(8,-14,.35,12);
 partition(-8,14,.35,12);
 partition(8,14,.35,12);
 // Roofs are separate connected roof planes, so the room arrangement reads clearly from above.
 const roofPanel=(label:string,x:number,z:number,w:number,d:number,material:THREE.Material)=>{
  add(w,.55,d,x,H+.275,z,material);
  add(w+.35,.16,.18,x,H+.18,z-d/2,trim);
  add(w+.35,.16,.18,x,H+.18,z+d/2,trim);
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
 // Main external entrance doors and frames; each door is placed on its room's outside elevation.
 const entrance=(x:number,z:number,side:"x"|"z")=>{
  if(side==="x"){add(.18,2.65,1.8,x,1.35,z,trim);add(.22,2.4,1.5,x+(x<0?.13:-.13),1.25,z,door);}
  else{add(1.8,2.65,.18,x,1.35,z,trim);add(1.5,2.4,.22,x,1.25,z+(z<0?.13:-.13),door);}
 };
 entrance(-halfW,-14,"x");
 entrance(halfW,-14,"x");
 entrance(-halfW,14,"x");
 entrance(halfW,14,"x");
 // Wide double entrance to the canteen on the west elevation.
 add(.2,2.9,3.2,-halfW,1.45,0,trim);add(.24,2.65,2.8,-halfW+.14,1.32,0,door);
 // Servery counter and large service window on the east-facing canteen wall.
 add(.18,1.25,7,halfW-.2,2.75,0,glass,false);
 add(1.1,.18,7,halfW+.35,2.15,0,trim);
 // Exterior windows for office and team rooms, with dark frames.
 for(const z of [-14,14])for(const x of [-8,8]){
  const wx=x<0?-halfW:halfW;
  add(.16,1.05,3.8,wx,2.65,z,trim,false);
  add(.12,.78,3.5,wx+(x<0?.1:-.1),2.65,z,glass,false);
 }
 // Interior door leaves and visible jambs along the canteen connections.
 for(const x of [-8,8]){
  for(const z of [-8,8]){
   add(1.35,2.35,.14,x,1.18,z,door);
   add(1.65,2.55,.16,x,1.28,z,trim,false);
  }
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
