import * as THREE from "three";

export type ArchitecturalPalette={concrete:number;metal:number;glass:number;timber:number;roof:number;accent:number};
export function createArchitecturalMaterials(palette:ArchitecturalPalette){
  return {
    concrete:new THREE.MeshStandardMaterial({color:palette.concrete,roughness:0.86,metalness:0.02}),
    metal:new THREE.MeshStandardMaterial({color:palette.metal,roughness:0.48,metalness:0.62}),
    glass:new THREE.MeshPhysicalMaterial({color:palette.glass,roughness:0.16,metalness:0.12,transparent:true,opacity:0.88,clearcoat:0.8}),
    timber:new THREE.MeshStandardMaterial({color:palette.timber,roughness:0.78,metalness:0}),
    roof:new THREE.MeshStandardMaterial({color:palette.roof,roughness:0.68,metalness:0.18}),
    accent:new THREE.MeshStandardMaterial({color:palette.accent,roughness:0.56,metalness:0.08})
  };
}
