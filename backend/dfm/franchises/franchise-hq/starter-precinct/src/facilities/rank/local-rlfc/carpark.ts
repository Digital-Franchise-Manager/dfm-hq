import * as THREE from "three";

export function createCarpark(scene: THREE.Scene) {
  const layout = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: 0x777b78, roughness: 0.92 });
  const marking = new THREE.MeshStandardMaterial({ color: 0xf4f2e8, roughness: 0.8 });
  const drive = new THREE.MeshStandardMaterial({ color: 0x252a27, roughness: 0.96 });
  const wheelStopMaterial = new THREE.MeshStandardMaterial({ color: 0xbbbdb5, roughness: 0.9 });

  const centreX = -76;
  const centreZ = -54;
  const bayWidth = 3;
  const bayDepth = 8;
  const bayCountPerRow = 15;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(48, 0.16, 25), concrete);
  slab.position.set(centreX, 0.08, centreZ);
  slab.receiveShadow = true;
  layout.add(slab);

  // Two parking banks: 15 marked spaces each, separated by one access aisle.
  for (const rowZ of [centreZ - 8.5, centreZ + 8.5]) {
    const firstBayX = centreX - (bayCountPerRow * bayWidth) / 2;
    for (let divider = 0; divider <= bayCountPerRow; divider++) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.035, bayDepth),
        marking
      );
      line.position.set(firstBayX + divider * bayWidth, 0.18, rowZ);
      layout.add(line);
    }

    const endLine = new THREE.Mesh(
      new THREE.BoxGeometry(bayCountPerRow * bayWidth, 0.035, 0.12),
      marking
    );
    endLine.position.set(centreX, 0.18, rowZ - bayDepth / 2);
    layout.add(endLine);

    // Low wheel stops sit at the aisle-facing end of each bay.
    const stopZ = rowZ < centreZ ? rowZ + bayDepth / 2 - 0.35 : rowZ - bayDepth / 2 + 0.35;
    for (let bay = 0; bay < bayCountPerRow; bay += 1) {
      const stop = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.18, 0.28),
        wheelStopMaterial
      );
      stop.position.set(firstBayX + bayWidth * bay + bayWidth / 2, 0.27, stopZ);
      stop.castShadow = true;
      layout.add(stop);
    }
  }

  const aisle = new THREE.Mesh(new THREE.BoxGeometry(45, 0.035, 6), drive);
  aisle.position.set(centreX, 0.18, centreZ);
  layout.add(aisle);

  layout.rotation.y = Math.PI / 2;
  layout.position.set(-76, 0, -54);
  scene.add(layout);

  const markedBays = bayCountPerRow * 2;
  if (markedBays !== 30) {
    throw new Error("Starter car park must contain exactly 30 marked spaces.");
  }
}
