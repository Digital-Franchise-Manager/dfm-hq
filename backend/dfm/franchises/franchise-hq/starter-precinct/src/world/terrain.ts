import * as THREE from "three";

export function createTerrain(scene: THREE.Scene) {
  const grass = new THREE.MeshStandardMaterial({ color: 0x526b43, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 220), grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.35;
  ground.receiveShadow = true;
  scene.add(ground);
  const boundary = new THREE.MeshStandardMaterial({ color: 0x252a27 });
  for (let x = -100; x <= 100; x += 10) {
    for (const z of [-75, 75]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.25, 0.22), boundary);
      post.position.set(x, 0.625, z);
      scene.add(post);
    }
  }
  for (const z of [-75, 75]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(200, 0.12, 0.12), boundary);
    rail.position.set(0, 1.1, z);
    scene.add(rail);
  }
  return ground;
}