import * as THREE from "three";

export function createTerrain(scene: THREE.Scene) {
  const grass = new THREE.MeshStandardMaterial({ color: 0x64834b, roughness: 0.98 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 260), grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.35;
  ground.receiveShadow = true;
  scene.add(ground);

  const fence = new THREE.MeshStandardMaterial({ color: 0x252a27, roughness: 0.78 });
  const gravelEdge = new THREE.MeshStandardMaterial({ color: 0xb7b2a4, roughness: 1 });
  const mulch = new THREE.MeshStandardMaterial({ color: 0x40382d, roughness: 1 });
  const shrubs = new THREE.MeshStandardMaterial({ color: 0x315b35, roughness: 1 });
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x594432, roughness: 1 });
  const canopyMaterial = new THREE.MeshStandardMaterial({ color: 0x416b3c, roughness: 1 });

  // Rectangular field enclosure with an opening on the car-park side.
  const left = -78, right = 78, rear = -56, front = 56, gateHalf = 5;
  const addPost = (x: number, z: number) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.25, 0.2), fence);
    post.position.set(x, 0.62, z);
    post.castShadow = true;
    scene.add(post);
  };
  for (let x = left; x <= right; x += 6) {
    addPost(x, rear);
    if (Math.abs(x) > gateHalf) addPost(x, front);
  }
  for (const x of [left, right]) {
    for (let z = rear + 6; z < front; z += 6) addPost(x, z);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, front - rear), fence);
    rail.position.set(x, 1.05, (front + rear) / 2);
    scene.add(rail);
  }
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(right - left, 0.12, 0.12), fence);
  backRail.position.set(0, 1.05, rear);
  scene.add(backRail);
  for (const [a, b] of [[left, -gateHalf], [gateHalf, right]]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.12, 0.12), fence);
    rail.position.set((a + b) / 2, 1.05, front);
    scene.add(rail);
  }

  // Gate opening and gravel-edged access drive leading to the foreground parking.
  const drive = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 35), gravelEdge);
  drive.position.set(0, -0.08, 77);
  drive.receiveShadow = true;
  scene.add(drive);

  // Clubhouse path runs from the canteen frontage toward the field's left side.
  const clubhouseWalk = new THREE.Mesh(new THREE.BoxGeometry(43, 0.1, 3.2), gravelEdge);
  clubhouseWalk.position.set(-72, -0.08, 39);
  clubhouseWalk.receiveShadow = true;
  scene.add(clubhouseWalk);
  const buildingLink = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 12), gravelEdge);
  buildingLink.position.set(-94, -0.08, 49);
  buildingLink.receiveShadow = true;
  scene.add(buildingLink);

  const addBed = (x: number, z: number, w: number, d: number) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), mulch);
    bed.position.set(x, -0.19, z);
    bed.receiveShadow = true;
    scene.add(bed);
    const shrub = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), shrubs);
    shrub.scale.set(w * 0.28, 0.42, d * 0.3);
    shrub.position.set(x, 0.1, z);
    shrub.castShadow = true;
    scene.add(shrub);
  };
  addBed(-112, 56, 5, 12);
  addBed(-112, 83, 5, 12);
  addBed(-72, 65, 5, 10);
  addBed(-48, 65, 5, 10);

  const addTree = (x: number, z: number, scale = 1) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 3.2 * scale, 7), trunkMaterial);
    trunk.position.set(x, 1.6 * scale, z);
    trunk.castShadow = true;
    scene.add(trunk);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.9 * scale, 10, 8), canopyMaterial);
    crown.position.set(x, 4 * scale, z);
    crown.scale.y = 1.12;
    crown.castShadow = true;
    scene.add(crown);
  };
  // Tree line around the outer site perimeter, leaving sightlines to the field.
  for (const x of [-132, -108, -84, -48, -12, 24, 60, 96, 120, 138]) {
    addTree(x, -112, 1.05);
    addTree(x, 119, 0.95);
  }
  for (const z of [-84, -48, -12, 24, 60, 96]) {
    addTree(-140, z, 0.95);
    addTree(140, z, 0.95);
  }

  return ground;
}
