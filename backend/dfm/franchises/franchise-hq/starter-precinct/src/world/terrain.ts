import * as THREE from "three";

export function createTerrain(scene:THREE.Scene){
 const grass=new THREE.MeshStandardMaterial({color:0x238b24,roughness:1});
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(340,320),grass);ground.rotation.x=-Math.PI/2;ground.position.y=-.35;ground.receiveShadow=true;scene.add(ground);
 const fence=new THREE.MeshStandardMaterial({color:0x202521,roughness:.8});
 const concrete=new THREE.MeshStandardMaterial({color:0xaaa9a5,roughness:1});
 const asphalt=new THREE.MeshStandardMaterial({color:0x34343a,roughness:1});
 const mulch=new THREE.MeshStandardMaterial({color:0x263c2d,roughness:1});
 const foliage=new THREE.MeshStandardMaterial({color:0x174b31,roughness:1});
 const addSlab=(w:number,d:number,x:number,z:number,material:THREE.Material,y=-.08)=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,.18,d),material);m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;
 };
 // Clubhouse-side concrete forecourt and connecting walk, positioned to the west of the field.
 addSlab(38,48,-78,27,concrete);
 addSlab(8,30,-56,40,concrete);
 addSlab(22,5,-43,5,concrete);
 // Charcoal car-park approach apron continues below the marked parking bays.
 addSlab(48,7,0,108,asphalt);
 // Enclosure follows the rotated field footprint: 68m wide x 112m long.
 const left=-39,right=39,rear=-78,front=68,gateHalf=6;
 const post=(x:number,z:number)=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.2,1.25,.2),fence);p.position.set(x,.62,z);p.castShadow=true;scene.add(p);};
 for(let x=left;x<=right;x+=6){post(x,rear);if(Math.abs(x)>gateHalf)post(x,front);}
 for(const x of [left,right]){for(let z=rear+6;z<front;z+=6)post(x,z);const rail=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,front-rear),fence);rail.position.set(x,1.05,0);scene.add(rail);}
 for(const z of [rear,front]){const a=new THREE.Mesh(new THREE.BoxGeometry(right-left,.12,.12),fence);a.position.set(0,1.05,z);scene.add(a);}
 // Open gate at the car-park end.
 const addBed=(x:number,z:number,w:number,d:number)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,.2,d),mulch);b.position.set(x,-.2,z);scene.add(b);const shrub=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),foliage);shrub.scale.set(w*.28,.42,d*.3);shrub.position.set(x,.1,z);shrub.castShadow=true;scene.add(shrub);};
 addBed(-113,-105,14,30);addBed(-90,-111,20,16);addBed(104,-112,28,12);
 const trunk=new THREE.MeshStandardMaterial({color:0x594432,roughness:1});
 const crown=new THREE.MeshStandardMaterial({color:0x174b31,roughness:1});
 const tree=(x:number,z:number,s=1)=>{const t=new THREE.Mesh(new THREE.CylinderGeometry(.22*s,.34*s,3.2*s,7),trunk);t.position.set(x,1.6*s,z);t.castShadow=true;scene.add(t);const c=new THREE.Mesh(new THREE.SphereGeometry(2*s,10,8),crown);c.position.set(x,4*s,z);c.scale.y=1.1;c.castShadow=true;scene.add(c);};
 // Dense vegetation at the north-west corner, with a lighter perimeter tree line elsewhere.
 for(const [x,z,s] of [[-137,-122,1.4],[-121,-118,1.15],[-145,-99,1.1],[-126,-93,1.25],[-105,-120,1.1]] as [number,number,number][])tree(x,z,s);
 for(const x of [-132,-96,-60,60,96,132]){tree(x,-120,.9);tree(x,122,.9);}
 for(const z of [-84,-42,42,84]){tree(-142,z,.9);tree(142,z,.9);}
 // Completed sealed access road from the precinct boundary to the car-park entry.
 const road=new THREE.MeshStandardMaterial({color:0x292d2b,roughness:.96});
 const roadMark=new THREE.MeshStandardMaterial({color:0xe8e6d9,roughness:.82});
 const kerb=new THREE.MeshStandardMaterial({color:0xb9b9af,roughness:.9});
 const roadSlab=new THREE.Mesh(new THREE.BoxGeometry(12,.22,56),road);
 roadSlab.position.set(0,-.12,129);roadSlab.receiveShadow=true;scene.add(roadSlab);
 // Road edge kerbs and shoulders.
 for(const x of [-6.25,6.25]){
  const k=new THREE.Mesh(new THREE.BoxGeometry(.35,.3,56),kerb);k.position.set(x,-.015,129);k.castShadow=true;scene.add(k);
 }
 // Broken centre line and entry/exit edge markings.
 for(let z=103;z<155;z+=7){
  const dash=new THREE.Mesh(new THREE.BoxGeometry(.16,.035,3.6),roadMark);dash.position.set(0,.015,z);scene.add(dash);
 }
 for(const x of [-5.1,5.1]){
  const edge=new THREE.Mesh(new THREE.BoxGeometry(.12,.035,54),roadMark);edge.position.set(x,.015,129);scene.add(edge);
 }
 // Broad turning apron joins the public access road to the parking aisle.
 const turn=new THREE.Mesh(new THREE.BoxGeometry(22,.16,9),asphalt);turn.position.set(0,-.12,108);turn.receiveShadow=true;scene.add(turn);
 // Pedestrian paving: a continuous forecourt walk and a marked footpath
 // along the outside of the clubhouse frontage. The road and pedestrian
 // surfaces remain visually distinct.
 addSlab(5,30,-55,28,concrete,-.06);
 addSlab(5,18,-51,50,concrete,-.06);
 // Small paved apron links the path to the car-park pedestrian arrival.
 addSlab(12,5,-30,82,concrete,-.06);
 // Accessible crossing between the car-park apron and the main pedestrian walk.
 const crossing=new THREE.Mesh(new THREE.BoxGeometry(4,.08,8),roadMark);
 crossing.position.set(-24,.035,87);crossing.receiveShadow=true;scene.add(crossing);
 // Kerbed edges and planted beds soften the clubhouse forecourt.
 const planter=(x:number,z:number,w:number,d:number)=>{
  const bed=new THREE.Mesh(new THREE.BoxGeometry(w,.22,d),mulch);bed.position.set(x,-.18,z);scene.add(bed);
  for(let i=0;i<Math.max(2,Math.floor(w/2.4));i++){
   const shrub=new THREE.Mesh(new THREE.SphereGeometry(.85,9,7),foliage);
   shrub.scale.set(1.1,.48,.9);shrub.position.set(x-w/2+1.2+i*2.4,.22,z);shrub.castShadow=true;scene.add(shrub);
  }
 };
 planter(-105,8,13,3.5);planter(-105,45,13,3.5);planter(-78,54,24,3);
 planter(-59,15,3,12);planter(-59,39,3,12);planter(-35,82,4,10);planter(35,112,5,24);
 // Roadside trees and low shrubs frame the arrival without obstructing the field.
 for(const z of [116,132,148]){tree(-16,z,.85);tree(16,z,.85);}
 for(const z of [20,42,64]){tree(-112,z,.72);tree(-45,z,.68);}
 // A simple precinct entry marker at the road head.
 const signBase=new THREE.Mesh(new THREE.BoxGeometry(4,.5,.7),fence);signBase.position.set(0,.25,151);scene.add(signBase);
 const signPanel=new THREE.Mesh(new THREE.BoxGeometry(3.8,1.5,.22),asphalt);signPanel.position.set(0,1.25,151);signPanel.castShadow=true;scene.add(signPanel);
 const signCanvas=document.createElement("canvas");signCanvas.width=512;signCanvas.height=256;
 const signCtx=signCanvas.getContext("2d");if(signCtx){signCtx.fillStyle="#111914";signCtx.fillRect(0,0,512,256);signCtx.fillStyle="#8acb32";signCtx.fillRect(0,0,18,256);signCtx.fillStyle="#ffffff";signCtx.font="bold 52px Arial";signCtx.textAlign="center";signCtx.textBaseline="middle";signCtx.fillText("HOME OF THE CLUB",265,128);}
 const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;
 const signFace=new THREE.Mesh(new THREE.PlaneGeometry(3.4,1.25),new THREE.MeshBasicMaterial({map:signTexture}));
 signFace.position.set(0,1.28,150.87);scene.add(signFace);

 // A continuous accessible pedestrian spine connects the clubhouse forecourt to the car park.
 const walk=(x1:number,z1:number,x2:number,z2:number,width=3.2)=>{
  const dx=x2-x1,dz=z2-z1,length=Math.hypot(dx,dz);
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,.16,length),concrete);
  mesh.position.set((x1+x2)/2,-.045,(z1+z2)/2);mesh.rotation.y=Math.atan2(dx,dz);mesh.receiveShadow=true;scene.add(mesh);
  const edgeMat=new THREE.MeshStandardMaterial({color:0x85877f,roughness:.95});
  for(const side of [-1,1]){const edging=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,length),edgeMat);edging.position.set(side*(width/2-.08),.015,0);mesh.add(edging);}
 };
 walk(-78,49,-78,62);walk(-78,62,-32,62);walk(-32,62,-26,75);walk(-26,75,-26,87);
 // Defined pedestrian crossing through the car-park aisle, linking to the lot's main arrival.
 for(let x=-5.5;x<=5.5;x+=2.2){const stripe=new THREE.Mesh(new THREE.BoxGeometry(1.15,.045,5.2),roadMark);stripe.position.set(x,.23,87);scene.add(stripe);}
 // Landscaped arrival islands, low planting and protected pedestrian edges.
 const island=(x:number,z:number,w:number,d:number)=>{
  const base=new THREE.Mesh(new THREE.BoxGeometry(w,.22,d),mulch);base.position.set(x,-.17,z);scene.add(base);
  for(let i=0;i<Math.max(2,Math.floor(w/2));i++){
   const shrub=new THREE.Mesh(new THREE.SphereGeometry(.7,10,8),foliage);shrub.scale.set(1.2,.48,.9);shrub.position.set(x-w/2+1+i*2,.18,z);shrub.castShadow=true;scene.add(shrub);
  }
 };
 island(-32,66,3,9);island(-20,77,7,2.8);island(20,77,7,2.8);
 island(-17,104,3,8);island(17,104,3,8);
 // Trees with multiple canopy clusters add depth around the precinct rather than isolated single spheres.
 const layeredTree=(x:number,z:number,s=1)=>{
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.18*s,.3*s,3.2*s,8),trunk);stem.position.set(x,1.6*s,z);stem.castShadow=true;scene.add(stem);
  const clusters:[[number,number,number,number],[number,number,number,number],[number,number,number,number],[number,number,number,number]]=[
   [0,3.8,0,1.65],[-.8,3.25,.3,1.15],[.85,3.45,-.25,1.2],[.1,4.65,.2,1.05]
  ];
  clusters.forEach(([dx,dy,dz,r],i)=>{const crown=new THREE.Mesh(new THREE.SphereGeometry(r*s,10,8),i%2?foliage:foliageLight);crown.position.set(x+dx*s,dy*s,z+dz*s);crown.scale.y=.92;crown.castShadow=true;scene.add(crown);});
 };
 for(const [x,z,s] of [[-115,58,.9],[-94,61,.85],[-52,69,.75],[-42,82,.8],[43,82,.8],[52,69,.75],[93,58,.9],[115,58,.9],[-135,92,1.1],[135,92,1.1],[-135,-70,1],[135,-70,1]] as [number,number,number][])layeredTree(x,z,s);
 // Road and path lighting: short pedestrian bollards and taller road luminaires.
 const poleMat=new THREE.MeshStandardMaterial({color:0x252b27,metalness:.25,roughness:.7});
 const lampMat=new THREE.MeshStandardMaterial({color:0xffe8bd,emissive:0xffc77b,emissiveIntensity:.75});
 const street=(x:number,z:number)=>{
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,6,8),poleMat);pole.position.set(x,3,z);pole.castShadow=true;scene.add(pole);
  const head=new THREE.Mesh(new THREE.BoxGeometry(.85,.16,.42),lampMat);head.position.set(x,5.95,z);scene.add(head);
  const light=new THREE.PointLight(0xffd7a0,.95,16,2);light.position.set(x,5.5,z);scene.add(light);
 };
 for(const z of [113,130,147]){street(-8.4,z);street(8.4,z);}
 for(const z of [57,70,83])street(-30,z);
 // Plaza seating and low bollards finish the clubhouse forecourt.
 for(const [x,z] of [[-91,47],[-66,47],[-90,7]] as [number,number][]){
  const seat=new THREE.Mesh(new THREE.BoxGeometry(2.4,.18,.55),trunk);seat.position.set(x,.58,z);scene.add(seat);
  for(const dx of [-.9,.9]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.14,.55,.14),poleMat);leg.position.set(x+dx,.3,z);scene.add(leg);}
 }
\n // Site ambience: light atmospheric distance falloff and a neutral sky backdrop.
 scene.fog=new THREE.Fog(0x9aa79a,185,310);
 return ground;
}
