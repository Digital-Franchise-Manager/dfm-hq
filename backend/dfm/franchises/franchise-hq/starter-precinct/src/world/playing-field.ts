import * as THREE from "three";

export function createPlayingField(scene: THREE.Scene) {
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(112, 0.12, 68),
    new THREE.MeshStandardMaterial({ color: 0x315a32 })
  );
  base.position.y = 0.06;
  scene.add(base);

  const field = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 58),
    new THREE.MeshStandardMaterial({ color: 0x477b3c })
  );
  field.rotation.x = -Math.PI / 2;
  field.position.y = 0.13;
  field.receiveShadow = true;
  scene.add(field);

  const marking = new THREE.MeshStandardMaterial({
    color: 0xe9eee2,
    roughness: 0.85
  });

  const addLine = (x: number, z: number, w: number, d: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), marking);
    mesh.position.set(x, 0.17, z);
    scene.add(mesh);
  };

  // Touchlines, try lines and halfway line.
  addLine(0, -29, 100, 0.25);
  addLine(0, 29, 100, 0.25);
  addLine(-50, 0, 0.25, 58);
  addLine(50, 0, 0.25, 58);
  addLine(0, 0, 0.22, 58);

  // Ten-metre intervals: 10, 20, 30, 40, 50, 40, 30, 20, 10.
  // These cross-field lines create the standard visual rhythm shown
  // in the supplied NRL field references.
  const metreMarks = [-40, -30, -20, -10, 0, 10, 20, 30, 40];
  for (const x of metreMarks) {
    if (x !== 0) addLine(x, 0, 0.16, 58);
  }

  // Goal-area / in-goal reference lines retained as field markings.
  for (const z of [-19, 19]) addLine(0, z, 100, 0.14);

  // Number labels are placed inside both touchlines and face upward.
  const numberAt = (x: number) => String(50 - Math.abs(x) / 1);
  const makeNumberTexture = (value: string) => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (context) {
      context.clearRect(0, 0, 128, 128);
      context.fillStyle = "#f3f4e9";
      context.font = "bold 78px Arial";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(value, 64, 66);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };

  for (const x of metreMarks) {
    const value = numberAt(x);
    for (const side of [-1, 1]) {
      const texture = makeNumberTexture(value);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const label = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), material);
      label.rotation.x = -Math.PI / 2;
      label.position.set(x, 0.205, side * 25.8);
      scene.add(label);
    }
  }

  // Rugby league goal uprights at both ends.
  for (const x of [-51.5, 51.5]) {
    const upright = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 9, 0.42),
      marking
    );
    upright.position.set(x, 4.6, 0);
    scene.add(upright);

    for (const z of [-4.1, 4.1]) {
      const cross = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.3, 8.2),
        marking
      );
      cross.position.set(x, 9, z);
      scene.add(cross);
    }
  }
}
