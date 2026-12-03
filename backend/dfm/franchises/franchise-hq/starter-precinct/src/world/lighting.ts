import * as THREE from "three";

export function createLighting(scene: THREE.Scene) {
  const hemisphere = new THREE.HemisphereLight(0xdce8f0,0x526044,2.1);scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(0xfff2d8,3.1);
  sun.position.set(-75,105,55);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-0.00015;sun.shadow.normalBias=0.025;
  sun.shadow.camera.left=-110;sun.shadow.camera.right=110;sun.shadow.camera.top=110;sun.shadow.camera.bottom=-110;scene.add(sun);
  const lamps: THREE.Object3D[]=[];
  const mastMaterial=new THREE.MeshStandardMaterial({color:0x252a27});
  const lampMaterial=new THREE.MeshStandardMaterial({color:0xe9e4c7,emissive:0x000000});
  for(const [x,z] of [[-39,-61],[39,-61],[-39,61],[39,61]]){
    const mast=new THREE.Mesh(new THREE.CylinderGeometry(.18,.28,12,8),mastMaterial);mast.position.set(x,6,z);mast.castShadow=true;scene.add(mast);
    const head=new THREE.Mesh(new THREE.BoxGeometry(1.8,.45,.9),lampMaterial);head.position.set(x,12,z);head.castShadow=true;scene.add(head);lamps.push(head);
    const light=new THREE.PointLight(0xffedc2,0,29,2);light.position.set(x,11.4,z);scene.add(light);lamps.push(light);
  }
  return (night:boolean)=>{
    scene.background=new THREE.Color(night?0x101820:0x9aa79a);
    if(scene.fog) (scene.fog as THREE.Fog).color.set(night?0x101820:0x9aa79a);
    sun.intensity=night ? 0.45 : 3.1;hemisphere.intensity=night ? 0.3 : 2.1;
    lamps.forEach(item=>{
      if(item instanceof THREE.PointLight)item.intensity=night?3.5:0;
      else (item as THREE.Mesh).material instanceof THREE.MeshStandardMaterial && ((item as THREE.Mesh).material as THREE.MeshStandardMaterial).emissive.set(night?0xd5c98d:0x000000);
    });
  };
}