import * as THREE from "three";

function makeRoomSign(label: string, background: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to create change-room sign texture");

  context.fillStyle = "#111714";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#a7e22e";
  context.fillRect(0, 0, 14, canvas.height);
  context.fillStyle = "#ffffff";
  context.font = "bold 66px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, 270, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    color: background,
    map: texture,
    roughness: 0.72
  });
}

export function createChangeRooms(scene: THREE.Scene) {
  const wall = new THREE.MeshStandardMaterial({ color: 0xc4c3b5, roughness: 0.88 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x333a35, roughness: 0.82 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x252c28, roughness: 0.72 });
  const doorMaterial = new THREE.MeshStandardMaterial({ color: 0x303a35, roughness: 0.7 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x78959a,
    metalness: 0.18,
    roughness: 0.22
  });
  const ventMaterial = new THREE.MeshStandardMaterial({ color: 0x59615b });

  // The two separate team allocations adjoin the clubhouse and each other.
  const roomWidth = 15;
  const roomDepth = 10;
  const roomHeight = 4.1;
  const sharedZ = 48.5;
  const roomCentres = [-55, -40];

  for (let index = 0; index < roomCentres.length; index += 1) {
    const x = roomCentres[index];
    const label = index === 0 ? "HOME" : "AWAY";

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

    // Dark fascia gives the low-pitch roof a finished edge.
    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(roomWidth + 0.35, 0.22, 0.22),
      trim
    );
    fascia.position.set(x, roomHeight - 0.04, sharedZ + roomDepth / 2 + 0.13);
    scene.add(fascia);

    // Each team has its own clearly separated, field-facing entrance.
    const doorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, 3.35, 0.22),
      trim
    );
    doorFrame.position.set(x - 3.8, 1.68, sharedZ + roomDepth / 2 + 0.12);
    scene.add(doorFrame);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(2.25, 3.05, 0.12),
      doorMaterial
    );
    door.position.set(x - 3.8, 1.55, sharedZ + roomDepth / 2 + 0.25);
    scene.add(door);

    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.42, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xc5c9bd, metalness: 0.65, roughness: 0.3 })
    );
    handle.position.set(x - 2.98, 1.55, sharedZ + roomDepth / 2 + 0.34);
    scene.add(handle);

    // High-level glazing admits daylight while preserving privacy.
    const windowFrame = new THREE.Mesh(
      new THREE.BoxGeometry(4.3, 0.9, 0.18),
      trim
    );
    windowFrame.position.set(x + 3.1, 3.05, sharedZ + roomDepth / 2 + 0.1);
    scene.add(windowFrame);

    const windowPane = new THREE.Mesh(
      new THREE.BoxGeometry(4.05, 0.68, 0.1),
      glass
    );
    windowPane.position.set(x + 3.1, 3.05, sharedZ + roomDepth / 2 + 0.21);
    scene.add(windowPane);

    const vent = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.42, 0.16),
      ventMaterial
    );
    vent.position.set(x + 3.1, 1.95, sharedZ + roomDepth / 2 + 0.1);
    scene.add(vent);

    for (let slat = 0; slat < 3; slat += 1) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(2.25, 0.045, 0.08),
        trim
      );
      bar.position.set(x + 3.1, 1.83 + slat * 0.12, sharedZ + roomDepth / 2 + 0.2);
      scene.add(bar);
    }

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 1.15, 0.16),
      makeRoomSign(label, 0xffffff)
    );
    sign.position.set(x, 4.95, sharedZ + roomDepth / 2 + 0.12);
    scene.add(sign);

    // A small wall light sits above each entrance.
    const lightHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.18, 0.25),
      trim
    );
    lightHousing.position.set(x - 3.8, 3.65, sharedZ + roomDepth / 2 + 0.25);
    scene.add(lightHousing);
  }
}
