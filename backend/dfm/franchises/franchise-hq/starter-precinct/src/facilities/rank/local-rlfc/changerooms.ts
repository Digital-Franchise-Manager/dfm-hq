import * as THREE from "three";

export function createChangeRooms(scene: THREE.Scene) {
  const wall = new THREE.MeshStandardMaterial({ color: 0xc4c3b5 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x333a35 });

  // The two team change rooms join the eastern side of the clubhouse.
  // Their west/east edges meet the clubhouse and each other, forming
  // one connected starter-facility building rather than detached blocks.
  const roomWidth = 15;
  const roomDepth = 10;
  const roomHeight = 4.1;
  const sharedZ = -31;
  const roomCentres = [-55, -40];

  for (const x of roomCentres) {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(roomWidth, roomHeight, roomDepth),
      wall
    );
    body.position.set(x, roomHeight / 2, sharedZ);
    body.castShadow = true;
    body.receiveShadow = true;
    scene.add(body);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(roomWidth + 0.8, 0.8, roomDepth + 0.8),
      roof
    );
    cap.position.set(x, roomHeight + 0.4, sharedZ);
    cap.castShadow = true;
    cap.receiveShadow = true;
    scene.add(cap);
  }
}
