import * as THREE from "three";

export function createTerrain(scene:THREE.Scene){
 const grass=new THREE.MeshStandardMaterial({color:0x238b24,roughness:1});
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(300,260),grass);ground.rotation.x=-Math.PI/2;ground.position.y=-.35;ground.receiveShadow=true;scene.add(ground);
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
 // Access lane connects the 30-space car park to the southern gate.
 addSlab(10,34,0,91,concrete);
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
 return ground;
}
