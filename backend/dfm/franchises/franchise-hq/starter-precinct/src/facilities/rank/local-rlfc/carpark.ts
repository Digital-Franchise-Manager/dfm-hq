import * as THREE from "three";

export function createCarpark(scene: THREE.Scene) {
  const concrete = new THREE.MeshStandardMaterial({ color: 0x777b78, roughness: 0.92 });
  const marking = new THREE.MeshStandardMaterial({ color: 0xf4f2e8, roughness: 0.8 });
  const drive = new THREE.MeshStandardMaterial({ color: 0x252a27, roughness: 0.96 });

  const centreX = -60;
  const centreZ = 27;
  const bayWidth = 3;
  const bayDepth = 8;
  const bayCountPerRow = 15;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(48, 0.16, 25), concrete);
  slab.position.set(centreX, 0.08, centreZ);
  slab.receiveShadow = true;
  scene.add(slab);

  // Two clearly separated parking banks: 15 spaces on each side of one access aisle.
  for (const rowZ of [centreZ - 8.5, centreZ + 8.5]) {
    const firstBayX = centreX - (bayCountPerRow * bayWidth) / 2;
    for (let divider = 0; divider <= bayCountPerRow; divider++) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.035, bayDepth),
        marking
      );
      line.position.set(firstBayX + divider * bayWidth, 0.18, rowZ);
      scene.add(line);
    }
    const endLine = new THREE.Mesh(
      new THREE.BoxGeometry(bayCountPerRow * bayWidth, 0.035, 0.12),
      marking
    );
    endLine.position.set(centreX, 0.18, rowZ - bayDepth / 2);
    scene.add(endLine);
  }

  const aisle = new THREE.Mesh(new THREE.BoxGeometry(45, 0.035, 6), drive);
  aisle.position.set(centreX, 0.18, centreZ);
  scene.add(aisle);

  const markedBays = bayCountPerRow * 2;
  if (markedBays !== 30) {
    throw new Error("Starter car park must contain exactly 30 marked spaces.");
  }
}
