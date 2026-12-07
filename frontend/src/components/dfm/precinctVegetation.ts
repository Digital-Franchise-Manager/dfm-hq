import {
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3
} from "three";
import { precinctRandom } from "./precinctMaterials";

export type PrecinctTree = { x: number; z: number; scale: number };

export function addPrecinctTrees(scene: any, trees: PrecinctTree[]) {
  const random = precinctRandom(88217);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;

  // Each crossed card holds a cluster of narrow leaves, with gaps for light and sky.
  for (let i = 0; i < 420; i++) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random());
    const x = 64 + Math.cos(angle) * radius * 56;
    const y = 64 + Math.sin(angle) * radius * 52;
    const lightness = 28 + random() * 28;
    context.fillStyle = `hsl(${78 + random() * 38}, ${25 + random() * 23}%, ${lightness}%)`;
    context.beginPath();
    context.ellipse(x, y, 3 + random() * 5, 0.85 + random() * 1.6, angle + random(), 0, Math.PI * 2);
    context.fill();
  }
  const leaves = new CanvasTexture(canvas);
  leaves.colorSpace = SRGBColorSpace;
  leaves.anisotropy = 4;
  const foliage = new MeshStandardMaterial({ map: leaves, side: DoubleSide, alphaTest: 0.38, roughness: 0.88 });
  const bark = new MeshStandardMaterial({ color: "#b1a598", roughness: 0.92 });
  const branchCount = 7;
  const cardsPerBranch = 5;
  const branches = new InstancedMesh(new CylinderGeometry(0.5, 1, 1, 7), bark, trees.length * (1 + branchCount));
  const crowns = new InstancedMesh(new PlaneGeometry(1, 1), foliage, trees.length * branchCount * cardsPerBranch);

  const pose = new Object3D();
  const yAxis = new Vector3(0, 1, 0);
  const direction = new Vector3();
  const color = new Color();
  let branchIndex = 0;
  let crownIndex = 0;

  const addBranch = (start: any, end: any, thickness: number) => {
    direction.subVectors(end, start);
    pose.position.copy(start).lerp(end, 0.5);
    pose.quaternion.setFromUnitVectors(yAxis, direction.clone().normalize());
    pose.scale.set(thickness, direction.length(), thickness);
    pose.updateMatrix();
    branches.setMatrixAt(branchIndex, pose.matrix);
    branches.setColorAt(branchIndex++, color.setScalar(0.64 + random() * 0.36));
  };

  for (const tree of trees) {
    const scale = tree.scale * (0.88 + random() * 0.24);
    const rotation = random() * Math.PI * 2;
    const base = new Vector3(tree.x, -0.04, tree.z);
    const tip = base.clone().add(new Vector3(0.4 * scale, 5.2 * scale, 0.2 * scale));
    addBranch(base, tip, 0.25 * scale);
    for (let branch = 0; branch < branchCount; branch++) {
      const height = branch / (branchCount - 1);
      const angle = rotation + branch * 2.4;
      const spread = (0.7 + random() * 1.15) * (1 - height * 0.52) * scale;
      const start = base.clone().lerp(tip, 0.47 + height * 0.38);
      const end = start.clone().add(new Vector3(Math.cos(angle) * spread, (0.9 + random()) * scale, Math.sin(angle) * spread));
      addBranch(start, end, (0.11 - height * 0.055) * scale);
      for (let card = 0; card < cardsPerBranch; card++) {
        pose.position.copy(end);
        pose.position.x += (random() - 0.5) * 1.5 * scale;
        pose.position.z += (random() - 0.5) * 1.5 * scale;
        pose.position.y += (random() - 0.35) * 1.6 * scale;
        pose.rotation.set((random() - 0.5) * 1.9, angle + card * 1.26, (random() - 0.5) * 1.2);
        pose.scale.set((1.8 + random()) * scale, (1.4 + random()) * scale, 1);
        pose.updateMatrix();
        crowns.setMatrixAt(crownIndex, pose.matrix);
        crowns.setColorAt(crownIndex++, color.setScalar(0.63 + random() * 0.37));
      }
    }
  }
  branches.castShadow = crowns.castShadow = true;
  branches.receiveShadow = crowns.receiveShadow = true;
  scene.add(branches, crowns);
  return leaves;
}
