import * as THREE from "three";

export function createPlayingField(scene: THREE.Scene) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(112, 0.12, 68), new THREE.MeshStandardMaterial({ color: 0x315a32 }));
  base.position.y = 0.06; scene.add(base);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(100, 58), new THREE.MeshStandardMaterial({ color: 0x477b3c }));
  field.rotation.x = -Math.PI / 2; field.position.y = 0.13; field.receiveShadow = true; scene.add(field);
  const marking = new THREE.MeshStandardMaterial({ color: 0xe9eee2 });
  const addLine = (x:number,z:number,w:number,d:number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,0.06,d),marking);
    mesh.position.set(x,0.17,z);scene.add(mesh);
  };
  addLine(0,-29,100,.25);addLine(0,29,100,.25);addLine(-50,0,.25,58);addLine(50,0,.25,58);addLine(0,0,.22,58);
  for(const x of [-40,-20,20,40]) addLine(x,0,.16,58);
  for(const z of [-19,19]) addLine(0,z,100,.14);
  for(const x of [-51.5,51.5]){
    const upright=new THREE.Mesh(new THREE.BoxGeometry(.42,9,.42),marking);upright.position.set(x,4.6,0);scene.add(upright);
    for(const z of [-4.1,4.1]){const cross=new THREE.Mesh(new THREE.BoxGeometry(.3,.3,8.2),marking);cross.position.set(x,9,z);scene.add(cross);}
  }
}