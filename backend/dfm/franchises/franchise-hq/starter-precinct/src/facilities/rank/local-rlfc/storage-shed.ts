import * as THREE from "three";
export function createStorageShed(scene:THREE.Scene){
 const wall=new THREE.MeshStandardMaterial({color:0x252a27}),roof=new THREE.MeshStandardMaterial({color:0x333a35});
 const body=new THREE.Mesh(new THREE.BoxGeometry(12,4.1,9),wall);body.position.set(34,2.05,-49);body.castShadow=true;scene.add(body);
 const cap=new THREE.Mesh(new THREE.BoxGeometry(12.8,.8,9.8),roof);cap.position.set(34,4.5,-49);scene.add(cap);
}