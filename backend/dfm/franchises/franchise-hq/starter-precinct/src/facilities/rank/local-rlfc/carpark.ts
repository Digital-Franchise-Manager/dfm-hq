import * as THREE from "three";
export function createCarpark(scene:THREE.Scene){
 const concrete=new THREE.MeshStandardMaterial({color:0x777b78}),marking=new THREE.MeshStandardMaterial({color:0xf4f2e8}),drive=new THREE.MeshStandardMaterial({color:0x252a27});
 const slab=new THREE.Mesh(new THREE.BoxGeometry(48,.16,31),concrete);slab.position.set(-60,.08,27);scene.add(slab);
 let bays=0;
 for(let row=0;row<3;row++)for(let col=0;col<10;col++){
  const line=new THREE.Mesh(new THREE.BoxGeometry(.13,.035,7.3),marking);line.position.set(-81+col*4.65,.2,15+row*8.2);scene.add(line);bays++;
 }
 const aisle=new THREE.Mesh(new THREE.BoxGeometry(48,.035,3.2),drive);aisle.position.set(-60,.2,27);scene.add(aisle);
 if(bays!==30)throw new Error("Starter car park must contain exactly 30 marked spaces.");
}