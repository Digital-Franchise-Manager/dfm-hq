import * as THREE from "three";

export function createTerrain(scene: THREE.Scene) {
  const grass = new THREE.MeshStandardMaterial({ color: 0x526b43, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 220), grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.35;
  ground.receiveShadow = true;
  scene.add(ground);

  const fence = new THREE.MeshStandardMaterial({ color: 0x252a27, roughness: 0.78 });
  const gateMetal = new THREE.MeshStandardMaterial({ color: 0x414844, metalness: 0.58, roughness: 0.48 });
  const concrete = new THREE.MeshStandardMaterial({ color: 0x777b78, roughness: 0.94 });
  const pathMaterial = new THREE.MeshStandardMaterial({ color: 0xaaa99d, roughness: 0.98 });

  // Perimeter fencing. The southern boundary has an eight-metre vehicle opening.
  const gateCentreX = -60;
  const gateHalfWidth = 4;
  for (let x = -100; x <= 100; x += 10) {
    if (Math.abs(x - gateCentreX) < gateHalfWidth + 0.1) continue;
    for (const z of [-75, 75]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.25, 0.22), fence);
      post.position.set(x, 0.625, z);
      post.castShadow = true;
      scene.add(post);
    }
  }

  // Side boundary rails.
  for (const x of [-100, 100]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 150), fence);
    rail.position.set(x, 1.1, 0);
    scene.add(rail);
  }

  // Rear boundary rail.
  const rearRail = new THREE.Mesh(new THREE.BoxGeometry(200, 0.12, 0.12), fence);
  rearRail.position.set(0, 1.1, -75);
  scene.add(rearRail);

  // Front boundary rail is split to leave the vehicle entrance clear.
  for (const [start, end] of [[-100, gateCentreX - gateHalfWidth], [gateCentreX + gateHalfWidth, 100]]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(end - start, 0.12, 0.12), fence);
    rail.position.set((start + end) / 2, 1.1, 75);
    scene.add(rail);
  }

  // Vehicle gate piers and two framed swing leaves.
  for (const x of [gateCentreX - gateHalfWidth, gateCentreX + gateHalfWidth]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.65), fence);
    pier.position.set(x, 1.1, 75);
    pier.castShadow = true;
    scene.add(pier);
  }
  for (const side of [-1, 1]) {
    const leaf = new THREE.Group();
    const width = gateHalfWidth;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(width, 1.35, 0.14), gateMetal);
    frame.position.set(side * width / 2, 0.95, 0);
    leaf.add(frame);
    const diagonal = new THREE.Mesh(new THREE.BoxGeometry(width * 1.25, 0.09, 0.1), gateMetal);
    diagonal.position.set(side * width / 2, 0.95, 0.09);
    diagonal.rotation.z = side * -0.42;
    leaf.add(diagonal);
    leaf.position.set(gateCentreX - side * gateHalfWidth, 0, 75);
    scene.add(leaf);
  }

  // A paved vehicle approach connects the gate to the starter car park.
  const driveway = new THREE.Mesh(new THREE.BoxGeometry(8, 0.12, 38), concrete);
  driveway.position.set(gateCentreX, -0.05, 55);
  driveway.receiveShadow = true;
  scene.add(driveway);

  // Narrow pedestrian verge alongside the driveway.
  const footpath = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 38), pathMaterial);
  footpath.position.set(gateCentreX + 5.2, -0.04, 55);
  footpath.receiveShadow = true;
  scene.add(footpath);

  return ground;
}
