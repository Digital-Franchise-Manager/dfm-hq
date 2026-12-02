import * as THREE from "three";

export function createStorageShed(scene: THREE.Group) {
  const wall = new THREE.MeshStandardMaterial({ color: 0x252a27, roughness: 0.86 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x333a35, roughness: 0.82 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x151b18, roughness: 0.75 });
  const doorMaterial = new THREE.MeshStandardMaterial({ color: 0x68716b, roughness: 0.76 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x78959a,
    metalness: 0.18,
    roughness: 0.25
  });

  const centreX = 34;
  const centreZ = -49;
  const width = 12;
  const depth = 9;
  const height = 4.1;
  const frontZ = centreZ + depth / 2;

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wall);
  body.position.set(centreX, height / 2, centreZ);
  body.castShadow = true;
  body.receiveShadow = true;
  scene.add(body);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.8, 9.8), roof);
  cap.position.set(centreX, 4.5, centreZ);
  cap.castShadow = true;
  cap.receiveShadow = true;
  scene.add(cap);

  // Full-height roof edge trim and a modest front fascia.
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(12.45, 0.22, 0.2),
    trim
  );
  fascia.position.set(centreX, 4.0, frontZ + 0.1);
  scene.add(fascia);

  // Wide lockable double-leaf equipment access door.
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 3.55, 0.22),
    trim
  );
  doorFrame.position.set(centreX, 1.78, frontZ + 0.12);
  scene.add(doorFrame);

  const rollerDoor = new THREE.Mesh(
    new THREE.BoxGeometry(4.45, 3.25, 0.12),
    doorMaterial
  );
  rollerDoor.position.set(centreX, 1.63, frontZ + 0.26);
  scene.add(rollerDoor);

  // Horizontal ribs make the roller shutter legible at game-camera distance.
  for (let rib = 0; rib < 12; rib += 1) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(4.35, 0.035, 0.045),
      trim
    );
    line.position.set(centreX, 0.18 + rib * 0.265, frontZ + 0.34);
    scene.add(line);
  }

  const lock = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.48, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xb9bdb4, metalness: 0.72, roughness: 0.28 })
  );
  lock.position.set(centreX + 0.22, 1.5, frontZ + 0.36);
  scene.add(lock);

  // Narrow high windows provide natural light without compromising storage security.
  for (const xOffset of [-4.35, 4.35]) {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.72, 0.16),
      trim
    );
    frame.position.set(centreX + xOffset, 3.25, frontZ + 0.08);
    scene.add(frame);

    const pane = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.5, 0.1),
      glass
    );
    pane.position.set(centreX + xOffset, 3.25, frontZ + 0.18);
    scene.add(pane);
  }

  // A small external security light is mounted above the equipment entrance.
  const lightHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.2, 0.3),
    trim
  );
  lightHousing.position.set(centreX, 3.85, frontZ + 0.24);
  scene.add(lightHousing);
}
