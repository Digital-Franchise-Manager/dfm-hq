import * as THREE from "three";

export function createCarpark(scene: THREE.Scene) {
  const layout = new THREE.Group();
  const gravelCanvas = document.createElement("canvas");
  gravelCanvas.width = 256; gravelCanvas.height = 256;
  const gravelContext = gravelCanvas.getContext("2d");
  if (!gravelContext) throw new Error("Unable to create gravel surface");
  gravelContext.fillStyle = "#aaa69a"; gravelContext.fillRect(0, 0, 256, 256);
  let seed = 9173; const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const stones = ["#858277", "#c5c0b1", "#999587", "#d1ccbd", "#77766e", "#b2ad9e"];
  for (let i = 0; i < 9500; i++) { gravelContext.fillStyle = stones[Math.floor(random() * stones.length)]; const x = random()*256, y = random()*256, r = 0.35+random()*1.25; gravelContext.beginPath(); gravelContext.ellipse(x,y,r*1.35,r,random()*Math.PI,0,Math.PI*2); gravelContext.fill(); }
  const gravelTexture = new THREE.CanvasTexture(gravelCanvas); gravelTexture.wrapS = THREE.RepeatWrapping; gravelTexture.wrapT = THREE.RepeatWrapping; gravelTexture.repeat.set(5,3); gravelTexture.colorSpace = THREE.SRGBColorSpace;
  const concrete = new THREE.MeshStandardMaterial({ map: gravelTexture, color: 0xffffff, roughness: 1 });
  const marking = new THREE.MeshStandardMaterial({ color: 0xf4f2e8, roughness: 0.8 });
  const drive = new THREE.MeshStandardMaterial({ color: 0x252a27, roughness: 0.96 });
  const wheelStopMaterial = new THREE.MeshStandardMaterial({ color: 0xbbbdb5, roughness: 0.9 });

  const centreX = 0;
  const centreZ = 87;
  const bayWidth = 3;
  const bayDepth = 8;
  const bayCountPerRow = 15;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(48, 0.16, 25), concrete);
  slab.position.set(0, 0.08, 0);
  slab.receiveShadow = true;
  layout.add(slab);

  // Two parking banks: 15 marked spaces each, separated by one access aisle.
  for (const rowZ of [-8.5, 8.5]) {
    const firstBayX = -(bayCountPerRow * bayWidth) / 2;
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
    endLine.position.set(0, 0.18, rowZ - bayDepth / 2);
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
  aisle.position.set(0, 0.18, 0);
  layout.add(aisle);

  layout.rotation.y = 0;
  layout.position.set(centreX, 0, centreZ);
  scene.add(layout);

  const markedBays = bayCountPerRow * 2;
  if (markedBays !== 30) {
    throw new Error("Starter car park must contain exactly 30 marked spaces.");
  }
}
