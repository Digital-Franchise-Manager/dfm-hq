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
 // Full sealed entry driveway from the public boundary to the car-park turning apron.
 const roadStart=105,roadEnd=160,roadLength=roadEnd-roadStart,roadCentre=(roadStart+roadEnd)/2,roadWidth=13;
 const roadSlab=new THREE.Mesh(new THREE.BoxGeometry(roadWidth,.22,roadLength),road);
 roadSlab.position.set(0,-.12,roadCentre);roadSlab.receiveShadow=true;scene.add(roadSlab);
 // Raised kerbs and concrete shoulders define both edges continuously.
 for(const x of [-roadWidth/2-.18,roadWidth/2+.18]){
  const k=new THREE.Mesh(new THREE.BoxGeometry(.36,.3,roadLength),kerb);k.position.set(x,-.015,roadCentre);k.castShadow=true;scene.add(k);
  const shoulder=new THREE.Mesh(new THREE.BoxGeometry(1.1,.12,roadLength),concrete);shoulder.position.set(x+Math.sign(x)*.72,-.17,roadCentre);shoulder.receiveShadow=true;scene.add(shoulder);
 }
 // Centre dashes, edge lines and a threshold marking at the parking entrance.
 for(let z=roadStart+2;z<roadEnd-1;z+=7){const dash=new THREE.Mesh(new THREE.BoxGeometry(.16,.035,3.6),roadMark);dash.position.set(0,.015,z);scene.add(dash);}
 for(const x of [-5.45,5.45]){const edge=new THREE.Mesh(new THREE.BoxGeometry(.12,.035,roadLength-2),roadMark);edge.position.set(x,.015,roadCentre);scene.add(edge);}
 const turn=new THREE.Mesh(new THREE.BoxGeometry(25,.18,12),asphalt);turn.position.set(0,-.12,106);turn.receiveShadow=true;scene.add(turn);
 // Continuous pedestrian route from the clubhouse forecourt to the car park.
 const walk=(ax:number,az:number,bx:number,bz:number,width:number)=>{
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);
  const slab=new THREE.Mesh(new THREE.BoxGeometry(width,.16,len),concrete);
  slab.position.set((ax+bx)/2,-.035,(az+bz)/2);slab.rotation.y=angle;slab.receiveShadow=true;scene.add(slab);
  for(const side of [-1,1]){
   const ox=Math.cos(angle)*side*(width/2+.12),oz=-Math.sin(angle)*side*(width/2+.12);
   const edging=new THREE.Mesh(new THREE.BoxGeometry(.16,.2,len),kerb);
   edging.position.set((ax+bx)/2+ox,-.02,(az+bz)/2+oz);edging.rotation.y=angle;scene.add(edging);
  }
 };
 walk(-58,27,-54,48,3.2);
 walk(-54,48,-43,62,3.2);
 walk(-43,62,-29,78,3.2);
 walk(-29,78,-24,86,3.2);
 // Zebra crossing at the pedestrian connection into the car park.
 for(let i=0;i<7;i++){const stripe=new THREE.Mesh(new THREE.BoxGeometry(3.4,.055,.48),roadMark);stripe.position.set(-19.5+i*.62,.035,101.5);stripe.receiveShadow=true;scene.add(stripe);}
 // Separate pedestrian footpath along the east edge of the access driveway.
 walk(8.4,108,8.4,158,2.2);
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
 // Trees and planted beds frame the driveway without intruding into vehicle swept paths.
 for(const z of [116,132,148]){tree(-17,z,.85);tree(17,z,.85);}
 for(const z of [18,38,58,78]){tree(-113,z,.72);tree(-43,z,.68);}
 // Entry monument sits beside the driveway rather than obstructing its centreline.
 const signBase=new THREE.Mesh(new THREE.BoxGeometry(.7,.5,4),fence);signBase.position.set(-10,.25,151);scene.add(signBase);
 const signPanel=new THREE.Mesh(new THREE.BoxGeometry(.22,2,4.2),asphalt);signPanel.position.set(-10,1.35,151);signPanel.castShadow=true;scene.add(signPanel);
 const signCanvas=document.createElement("canvas");signCanvas.width=512;signCanvas.height=256;
 const signCtx=signCanvas.getContext("2d");if(signCtx){signCtx.fillStyle="#111914";signCtx.fillRect(0,0,512,256);signCtx.fillStyle="#8acb32";signCtx.fillRect(0,0,18,256);signCtx.fillStyle="#ffffff";signCtx.font="bold 52px Arial";signCtx.textAlign="center";signCtx.textBaseline="middle";signCtx.fillText("YOUR FRANCHISE",265,128);}
 const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;
 const signFace=new THREE.Mesh(new THREE.PlaneGeometry(1.8,3.7),new THREE.MeshBasicMaterial({map:signTexture,side:THREE.DoubleSide}));
 signFace.position.set(-9.86,1.4,151);signFace.rotation.y=Math.PI/2;scene.add(signFace);
 // Low bollard lights mark the driveway and pedestrian route.
 const bollardMat=new THREE.MeshStandardMaterial({color:0x202a24,emissive:0x91d52d,emissiveIntensity:.25});
 for(const z of [112,122,132,142,152])for(const x of [-7.8,7.8]){
  const bollard=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,.9,8),bollardMat);bollard.position.set(x,.45,z);bollard.castShadow=true;scene.add(bollard);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.08,8),new THREE.MeshStandardMaterial({color:0x91d52d,emissive:0x334d12}));cap.position.set(x,.91,z);scene.add(cap);
 }
 // Additional low-maintenance landscape structure around the car park and clubhouse arrival.
 // Shrub clusters add a continuous planted edge instead of isolated single spheres.
 const shrubMat=new THREE.MeshStandardMaterial({color:0x285c37,roughness:1});
 const accentShrub=new THREE.MeshStandardMaterial({color:0x5d873d,roughness:1});
 const shrubCluster=(x:number,z:number,count=5,spacing=1.25)=>{
  for(let i=0;i<count;i++){
   const s=.55+(i%3)*.12;
   const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.75*s,1),i%2?shrubMat:accentShrub);
   bush.scale.set(1.25,.72,1);bush.position.set(x+(i-(count-1)/2)*spacing,.48,z+(i%2)*.35);
   bush.castShadow=true;scene.add(bush);
  }
 };
 shrubCluster(-103,5,7);shrubCluster(-103,49,7);shrubCluster(-66,53,9);
 shrubCluster(-56,11,5);shrubCluster(-56,43,5);
 shrubCluster(-28,70,7);shrubCluster(28,70,7);shrubCluster(28,101,7);
 // Small ornamental trees and shrubs define the pedestrian arrival while keeping parking bays clear.
 for(const [x,z] of [[-30,68],[-30,104],[30,68],[30,104],[-18,104],[18,104]] as [number,number][])tree(x,z,.72);
 // Full-height pedestrian-scale street lights on the access road, each with a warm pool of light.
 const poleMat=new THREE.MeshStandardMaterial({color:0x252b27,metalness:.45,roughness:.5});
 const lampHeadMat=new THREE.MeshStandardMaterial({color:0xece8d6,emissive:0x9d8d58,emissiveIntensity:.45});
 for(const z of [118,136,154]){
  const x=9.7;
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,5.2,8),poleMat);pole.position.set(x,2.6,z);pole.castShadow=true;scene.add(pole);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(1.2,.09,.09),poleMat);arm.position.set(x-.55,5.05,z);scene.add(arm);
  const head=new THREE.Mesh(new THREE.BoxGeometry(.65,.16,.42),lampHeadMat);head.position.set(x-1.05,4.98,z);scene.add(head);
  const light=new THREE.PointLight(0xffe5b5,1.1,12,2);light.position.set(x-1.05,4.7,z);scene.add(light);
 }
 // Low bollard lights continue the walkway illumination around the clubhouse frontage.
 for(const [x,z] of [[-58,22],[-55,48],[-42,63],[-28,80]] as [number,number][]){
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.1,.13,.72,8),poleMat);post.position.set(x,.36,z);scene.add(post);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.08,8),lampHeadMat);cap.position.set(x,.75,z);scene.add(cap);
 }
 // Site ambience: light atmospheric distance falloff and a neutral sky backdrop.
 scene.fog=new THREE.Fog(0x9aa79a,185,310);
 return ground;
}
