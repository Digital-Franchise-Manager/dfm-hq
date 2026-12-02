import * as THREE from "three";

export function createClubhouse(scene: THREE.Scene) {
  const wall = new THREE.MeshStandardMaterial({ color: 0xc4c3b5, roughness: 0.88 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x333a35, roughness: 0.82 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x52717a,
    roughness: 0.24,
    metalness: 0.18,
    transparent: true,
    opacity: 0.88
  });
  const trim = new THREE.MeshStandardMaterial({ color: 0x202723, roughness: 0.72 });
  const sign = new THREE.MeshStandardMaterial({ color: 0x83bd36, emissive: 0x18270a, roughness: 0.58 });
  const doorMaterial = new THREE.MeshStandardMaterial({ color: 0x303b36, roughness: 0.65 });

  const siteOffsetZ = 72;

  const addBox = (
    x: number, y: number, z: number,
    w: number, h: number, d: number,
    material: THREE.Material,
    castShadow = true
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x - 18, y + h / 2, 112 - (z + siteOffsetZ));
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };

  // Main clubhouse shell and low-pitched flat roof cap.
  addBox(-76, 0, -31, 27, 5.4, 15, wall);
  addBox(-76, 5.4, -31, 28.5, 1.3, 16.5, roof);

  // Dark fascia band gives the roof a defined architectural edge.
  addBox(-76, 5.05, -23.42, 27.4, 0.32, 0.22, trim);
  addBox(-76, 5.05, -38.58, 27.4, 0.32, 0.22, trim);

  // Street-facing glazing panels with dark mullions.
  for (const x of [-85.5, -78, -70.5]) {
    addBox(x, 1.35, -23.39, 5.4, 2.55, 0.16, glass, false);
    addBox(x - 2.7, 1.3, -23.28, 0.12, 2.7, 0.12, trim);
    addBox(x + 2.7, 1.3, -23.28, 0.12, 2.7, 0.12, trim);
    addBox(x, 2.58, -23.28, 5.5, 0.12, 0.12, trim);
  }

  // Main entry door and frame, set near the change-room connection.
  addBox(-65.5, 0.15, -23.32, 2.1, 3.1, 0.2, doorMaterial);
  addBox(-66.72, 0.1, -23.17, 0.12, 3.3, 0.18, trim);
  addBox(-64.28, 0.1, -23.17, 0.12, 3.3, 0.18, trim);
  addBox(-65.5, 3.32, -23.17, 2.56, 0.14, 0.18, trim);
  addBox(-64.82, 1.55, -23.16, 0.08, 0.08, 0.08, sign);

  // Canteen servery opening and narrow projecting counter.
  addBox(-82, 3.05, -23.31, 4.8, 1.15, 0.18, glass, false);
  addBox(-82, 2.94, -22.92, 5.5, 0.18, 0.8, trim);
  addBox(-82, 4.28, -23.15, 5.5, 0.16, 0.24, trim);

  // Simple entrance canopy with two slim supports.
  addBox(-67, 3.65, -21.95, 6.5, 0.28, 3.2, roof);
  for (const x of [-69.8, -64.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.55, 0.18), trim);
    post.position.set(x - 18, 1.78, 112 - (-20.65 + siteOffsetZ));
    post.castShadow = true;
    scene.add(post);
  }

  // Clubhouse identity panel: neutral wording-free sign plate for later branding.
  addBox(-76, 4.45, -23.25, 9.2, 0.82, 0.22, trim);
  addBox(-76, 4.55, -23.1, 8.5, 0.48, 0.08, sign, false);

  // Existing side glazing retained along the eastern elevation.
  addBox(-62.3, 1.1, -31, 0.15, 2.6, 7.5, glass, false);
  addBox(-76, 1.2, -38.58, 12, 2.2, 0.12, trim);
}
