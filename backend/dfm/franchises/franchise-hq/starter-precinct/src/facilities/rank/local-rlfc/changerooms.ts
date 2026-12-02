import * as THREE from "three";
export function createChangeRooms(scene:THREE.Scene){
 const wall=new THREE.MeshStandardMaterial({color:0xc4c3b5}),roof=new THREE.MeshStandardMaterial({color:0x333a35});
 for(const x of [-38,-15]){
  const body=new THREE.Mesh(new THREE.BoxGeometry(15,4.1,10),wall);body.position.set(x,2.05,-49);body.castShadow=true;scene.add(body);
  const cap=new THREE.Mesh(new THREE.BoxGeometry(15.8,.8,10.8),roof);cap.position.set(x,4.5,-49);scene.add(cap);
 }
}