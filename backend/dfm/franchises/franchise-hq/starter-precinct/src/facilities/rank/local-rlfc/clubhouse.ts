import * as THREE from "three";
export function createClubhouse(scene:THREE.Scene){
 const wall=new THREE.MeshStandardMaterial({color:0xc4c3b5}),roof=new THREE.MeshStandardMaterial({color:0x333a35}),glass=new THREE.MeshStandardMaterial({color:0x52717a,roughness:.28});
 const add=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y+h/2,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);};
 add(-76,0,-31,27,5.4,15,wall);add(-76,5.4,-31,28.5,1.3,16.5,roof);
 add(-62.3,1.1,-23.35,.15,2.6,7.5,glass);add(-76,1.2,-38.58,12,2.2,.12,roof);
}