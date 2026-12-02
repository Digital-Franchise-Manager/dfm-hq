import * as THREE from "three";

function makeGravelTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to create gravel texture");
  context.fillStyle = "#aaa69a";
  context.fillRect(0, 0, 256, 256);
  let seed = 9173;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const stones = ["#858277", "#c5c0b1", "#999587", "#d1ccbd", "#77766e", "#b2ad9e"];
  for (let i = 0; i < 9500; i += 1) {
    context.fillStyle = stones[Math.floor(random() * stones.length)];
    const x = random() * 256, y = random() * 256, r = 0.35 + random() * 1.25;
    context.beginPath();
    context.ellipse(x, y, r * 1.35, r, random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createCarpark(scene: THREE.Scene) {
  const layout = new THREE.Group();
  const gravel = new THREE.MeshStandardMaterial({ map: makeGravelTexture(), color: 0xffffff, roughness: 1 });
  const marking = new THREE.MeshStandardMaterial({ color: 0xf4f2e8, roughness: 0.85 });
  const wheelStopMaterial = new THREE.MeshStandardMaterial({ color: 0xbbbdb5, roughness: 0.9 });
  const centreX = 0;
  const centreZ = 87;
  const bayWidth = 3;
  const bayDepth = 8;
  const bayCountPerRow = 15;

  const slab = new THREE.Mesh(new THREE.BoxGeometry(48, 0.18, 25), gravel);
  slab.position.set(0, 0.08, 0);
  slab.receiveShadow = true;
  layout.add(slab);

  // Two banks of 15 spaces give the starter precinct exactly 30 bays.
  for (const rowZ of [-8.5, 8.5]) {
    const firstBayX = -(bayCountPerRow * bayWidth) / 2;
    for (let divider = 0; divider <= bayCountPerRow; divider += 1) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, bayDepth), marking);
      line.position.set(firstBayX + divider * bayWidth, 0.18, rowZ);
      layout.add(line);
    }
    const endLine = new THREE.Mesh(new THREE.BoxGeometry(bayCountPerRow * bayWidth, 0.035, 0.12), marking);
    endLine.position.set(0, 0.18, rowZ - bayDepth / 2);
    layout.add(endLine);

    const stopZ = rowZ < 0 ? rowZ + bayDepth / 2 - 0.35 : rowZ - bayDepth / 2 + 0.35;
    for (let bay = 0; bay < bayCountPerRow; bay += 1) {
      const stop = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.18, 0.28), wheelStopMaterial);
      stop.position.set(firstBayX + bayWidth * bay + bayWidth / 2, 0.27, stopZ);
      stop.castShadow = true;
      layout.add(stop);
    }
  }

  const markedBays = bayCountPerRow * 2;
  if (markedBays !== 30) throw new Error("Starter car park must contain exactly 30 marked spaces.");
  layout.position.set(centreX, 0, centreZ);
  scene.add(layout);
}
