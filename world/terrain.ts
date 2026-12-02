import * as THREE from "three";

export function createTerrain(scene: THREE.Scene) {
  const grass = new THREE.MeshStandardMaterial({ color: 0x64834b, roughness: 0.98 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 260), grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.35;
  ground.receiveShadow = true;
  scene.add(ground);

  const fence = new THREE.MeshStandardMaterial({ color: 0x252a27, roughness: 0.78 });
  const concrete = new THREE.MeshStandardMaterial({ color: 0xaaa99d, roughness: 0.95 });
  const mulch = new THREE.MeshStandardMaterial({ color: 0x40382d, roughness: 1 });
  const shrubs = new THREE.MeshStandardMaterial({ color: 0x315b35, roughness: 1 });
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x594432, roughness: 1 });
  const canopyMaterial = new THREE.MeshStandardMaterial({ color: 0x416b3c, roughness: 1 });

  // Field enclosure: a clean rectangular fence with a centred vehicle/pedestrian gate.
  const left = -78, right = 78, rear = -56, front = 56;
  const gateHalf = 5;
  const post = (x: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.25, 0.2), fence);
    mesh.position.set(x, 0.62, z);
    mesh.castShadow = true;
    scene.add(mesh);
  };
  for (let x = left; x <= right; x += 6) {
    post(x, rear);
    if (Math.abs(x) > gateHalf) post(x, front);
  }
  for (const x of [left, right]) {
    for (let z = rear + 6; z < front; z += 6) post(x, z);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, front - rear), fence);
    rail.position.set(x, 1.05, (front + rear) / 2);
    scene.add(rail);
  }
  const rearRail = new THREE.Mesh(new THREE.BoxGeometry(right - left, 0.12, 0.12), fence);
  rearRail.position.set(0, 1.05, rear);
  scene.add(rearRail);
  for (const [a, b] of [[left, -gateHalf], [gateHalf, right]]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.12, 0.12), fence);
    rail.position.set((a + b) / 2, 1.05, front);
    scene.add(rail);
  }

  // Broad access apron and a direct driveway from the southern gate to the car park.
  const driveway = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 19), concrete);
  driveway.position.set(0, -0.08, 65.5);
  driveway.receiveShadow = true;
  scene.add(driveway);

  // Clubhouse entrance path approaches from the field-facing side of the building.
  const clubhousePath = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 13), concrete);
  clubhousePath.position.set(-83, -0.08, 55.5);
  clubhousePath.rotation.y = Math.PI / 2;
  clubhousePath.receiveShadow = true;
  scene.add(clubhousePath);
  const linkPath = new THREE.Mesh(new THREE.BoxGeometry(12, 0.1, 3), concrete);
  linkPath.position.set(-76, -0.08, 49);
  linkPath.receiveShadow = true;
  scene.add(linkPath);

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
  addBed(-112, 64, 5, 13);
  addBed(-112, 88, 5, 12);
  addBed(-77, 67, 4, 10);
  addBed(-52, 67, 4, 10);
  addBed(31, 69, 10, 3);
  addBed(-31, 69, 10, 3);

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
  // Mature trees frame the outer site without obscuring the playing surface.
  for (const x of [-132, -112, -90, -60, -30, 0, 30, 60, 90, 112, 132]) {
    addTree(x, -112, x % 2 === 0 ? 1.15 : 0.95);
    addTree(x, 116, 0.95);
  }
  for (const z of [-82, -52, -22, 8, 38, 68, 96]) {
    addTree(-138, z, 0.95);
    addTree(138, z, 0.95);
  }

  return ground;
}
