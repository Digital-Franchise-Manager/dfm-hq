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
 const left=-39,right=39,rear=-78,front=78,gateHalf=6;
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
 const roadSlab=new THREE.Mesh(new THREE.BoxGeometry(12,.22,42),road);
 roadSlab.position.set(0,-.12,131);roadSlab.receiveShadow=true;scene.add(roadSlab);
 // Road edge kerbs and shoulders.
 for(const x of [-6.25,6.25]){
  const k=new THREE.Mesh(new THREE.BoxGeometry(.35,.3,42),kerb);k.position.set(x,-.015,131);k.castShadow=true;scene.add(k);
 }
 // Broken centre line and entry/exit edge markings.
 for(let z=112;z<151;z+=7){
  const dash=new THREE.Mesh(new THREE.BoxGeometry(.16,.035,3.6),roadMark);dash.position.set(0,.015,z);scene.add(dash);
 }
 for(const x of [-5.1,5.1]){
  const edge=new THREE.Mesh(new THREE.BoxGeometry(.12,.035,40),roadMark);edge.position.set(x,.015,131);scene.add(edge);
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
 // Site ambience: light atmospheric distance falloff and a neutral sky backdrop.
 scene.fog=new THREE.Fog(0x9aa79a,185,310);
 return ground;
}
