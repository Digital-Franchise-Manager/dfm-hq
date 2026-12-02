import * as THREE from "three";

// Dimensions taken from the supplied field diagrams.
// Playing area: 100m x 68m. In-goal: 6m per end by default,
// configurable up to 11m per end.
export const RUGBY_LEAGUE_FIELD = Object.freeze({
  playingLength: 100,
  width: 68,
  inGoalDepth: 6,
  minInGoalDepth: 6,
  maxInGoalDepth: 11
});

const { playingLength, width, inGoalDepth } = RUGBY_LEAGUE_FIELD;
const totalLength = playingLength + inGoalDepth * 2;

export function createPlayingField(scene: THREE.Scene) {
  const fieldGroup = new THREE.Group();\n  const grass = new THREE.MeshStandardMaterial({ color: 0x477b3c, roughness: 1 });
  const inGoalGrass = new THREE.MeshStandardMaterial({ color: 0x3e7137, roughness: 1 });
  const apronGrass = new THREE.MeshStandardMaterial({ color: 0x315a32, roughness: 1 });
  const mownGrass = new THREE.MeshStandardMaterial({ color: 0x4d8242, roughness: 1 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe9eee2, roughness: 0.85 });
  const red = new THREE.MeshStandardMaterial({ color: 0xb83b32, roughness: 0.85 });

  const halfPlaying = playingLength / 2;
  const halfTotal = totalLength / 2;
  const halfWidth = width / 2;
  const tryLinePositions = [-halfPlaying, halfPlaying];

  // Surrounding grass apron and the full playing surface, including in-goals.
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(totalLength + 4, 0.12, width + 4),
    apronGrass
  );
  apron.position.y = 0.06;
  apron.receiveShadow = true;
  fieldGroup.add(apron);

  const fieldSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(totalLength, width),
    grass
  );
  fieldSurface.rotation.x = -Math.PI / 2;
  fieldSurface.position.y = 0.13;
  fieldSurface.receiveShadow = true;
  fieldGroup.add(fieldSurface);

  // Subtle alternating mowing bands add scale and visual definition without
  // changing the field dimensions or the painted line layout.
  const stripeWidth = 10;
  for (let index = 0; index < playingLength / stripeWidth; index++) {
    if (index % 2 === 0) continue;
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(stripeWidth, width),
      mownGrass
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(-halfPlaying + stripeWidth * (index + 0.5), 0.142, 0);
    stripe.receiveShadow = true;
    fieldGroup.add(stripe);
  }

  // Slightly differentiated in-goal panels make the try areas legible.
  for (const end of [-1, 1]) {
    const zone = new THREE.Mesh(
      new THREE.PlaneGeometry(inGoalDepth, width),
      inGoalGrass
    );
    zone.rotation.x = -Math.PI / 2;
    zone.position.set(end * (halfPlaying + inGoalDepth / 2), 0.145, 0);
    zone.receiveShadow = true;
    fieldGroup.add(zone);
  }

  const addLine = (
    x: number,
    z: number,
    lineWidth: number,
    lineDepth: number,
    material: THREE.Material = white
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(lineWidth, 0.045, lineDepth),
      material
    );
    mesh.position.set(x, 0.18, z);
    fieldGroup.add(mesh);
  };

  // Perimeter: two touchlines and two dead-ball lines.
  addLine(0, -halfWidth, totalLength, 0.18);
  addLine(0, halfWidth, totalLength, 0.18);
  addLine(-halfTotal, 0, 0.18, width);
  addLine(halfTotal, 0, 0.18, width);

  // Try lines mark the ends of the 100m playing area.
  for (const x of tryLinePositions) addLine(x, 0, 0.2, width);

  // Ten-metre lines measured inward from each try line:
  // 10, 20, 30, 40, halfway, 40, 30, 20, 10.
  const linePositions = [-40, -30, -20, -10, 0, 10, 20, 30, 40];
  for (const x of linePositions) {
    const isFortyMetre = Math.abs(x) === 10;
    // The 50m halfway line is white; only the 40m lines are red.
    addLine(x, 0, isFortyMetre ? 0.19 : 0.14, width,
      isFortyMetre ? red : white);
  }

  // Short hash marks on both sides of each 10m line, 10m in from
  // the touchlines. They run parallel to the field's length axis.
  for (const x of linePositions.filter(value => value !== 0)) {
    for (const side of [-1, 1]) {
      const hash = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.045, 0.14),
        white
      );
      hash.position.set(x, 0.18, side * (halfWidth - 10));
      fieldGroup.add(hash);
    }
  }

  // Numbering at both touchlines: 10-20-30-40-50-40-30-20-10.
  const numberAt = (x: number) => String(50 - Math.abs(x));
  const makeNumberTexture = (value: string) => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (context) {
      context.clearRect(0, 0, 128, 128);
      context.fillStyle = "#f3f4e9";
      context.font = "bold 76px Arial";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(value, 64, 66);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };

  for (const x of linePositions) {
    for (const side of [-1, 1]) {
      const texture = makeNumberTexture(numberAt(x));
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const label = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), material);
      label.rotation.x = -Math.PI / 2;
      label.position.set(x, 0.205, side * (halfWidth - 4.5));
      fieldGroup.add(label);
    }
  }

  // Directional triangular arrows beside every distance number on both
  // touchlines. Arrows point outwards towards the corresponding in-goal:
  // left half points left, right half points right. The halfway 50m marker
  // carries arrows in both directions.
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0);
  arrowShape.lineTo(1.15, 0.62);
  arrowShape.lineTo(1.15, -0.62);
  arrowShape.closePath();
  const arrowGeometry = new THREE.ShapeGeometry(arrowShape);
  const arrowMaterial = new THREE.MeshBasicMaterial({
    color: 0xf3f4e9,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false
  });

  for (const x of linePositions) {
    const directions = x === 0 ? [-1, 1] : [Math.sign(x)];
    for (const direction of directions) {
      for (const side of [-1, 1]) {
        const arrow = new THREE.Mesh(arrowGeometry, arrowMaterial);
        arrow.rotation.x = -Math.PI / 2;
        if (direction > 0) arrow.rotation.z = Math.PI;
        arrow.position.set(x + direction * 2.0, 0.215, side * (halfWidth - 4.5));
        fieldGroup.add(arrow);
      }
    }
  }

  // Rugby league goalposts at each try line: two uprights and crossbar.
  for (const x of tryLinePositions) {
    for (const z of [-3.0, 3.0]) {
      const upright = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 9, 0.22),
        white
      );
      upright.position.set(x, 4.65, z);
      upright.castShadow = true;
      fieldGroup.add(upright);
    }

    const crossbar = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.22, 6.2),
      white
    );
    crossbar.position.set(x, 3.0, 0);
    fieldGroup.add(crossbar);
  }

  // Rotate the complete field so its 112m length runs vertically in the bird’s-eye site plan.\n  fieldGroup.rotation.y = -Math.PI / 2;\n  scene.add(fieldGroup);\n\n  // Expose dimensions on the scene for later facility/terrain alignment.
  scene.userData.rugbyLeagueField = {
    playingLength,
    width,
    inGoalDepth,
    totalLength,
    tryLinePositions: [...tryLinePositions],
    deadBallLinePositions: [-halfTotal, halfTotal]
  };
}
