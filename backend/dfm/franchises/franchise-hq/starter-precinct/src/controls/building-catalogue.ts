import * as THREE from "three";
import {createRoundedBoxGeometry} from "../graphics/geometry/rounded-box";
import {createWindowAssembly,createDoorAssembly} from "../graphics/geometry/architectural-details";

export const REGIONS = ["Metro HQ", "Inner Urban", "Suburban", "Coastal", "Regional", "Rural", "Remote"] as const;
export const LEVELS = ["Local Challengers", "District Challengers", "Regional Challengers", "State Challengers", "National Challengers", "International Challengers", "Elite Challengers"] as const;
export type Region = typeof REGIONS[number];
export type Level = typeof LEVELS[number];
export type BuildCategory = "Home Ground" | "Assets" | "Facilities";
export type BuildItem = { id: string; name: string; category: BuildCategory; kind: "building" | "stand" | "parking" | "screen" | "vehicle" | "training" | "medical" | "shed" };

export const BUILD_CATALOGUE: BuildItem[] = [
  { id: "stadium", name: "Stadiums", category: "Home Ground", kind: "stand" },
  { id: "clubhouse", name: "Clubhouses", category: "Home Ground", kind: "building" },
  { id: "grandstand", name: "Grandstands", category: "Home Ground", kind: "stand" },
  { id: "carpark", name: "Carparks", category: "Home Ground", kind: "parking" },
  { id: "storage-shed", name: "Storage Sheds", category: "Home Ground", kind: "shed" },
  { id: "scoreboard", name: "Scoreboards", category: "Home Ground", kind: "screen" },
  { id: "led-screen", name: "LED Screens", category: "Home Ground", kind: "screen" },
  { id: "merch-store", name: "Merch Store", category: "Assets", kind: "building" },
  { id: "leagues-club", name: "Leagues Club", category: "Assets", kind: "building" },
  { id: "hotel", name: "Hotels", category: "Assets", kind: "building" },
  { id: "apartments", name: "Apartments", category: "Assets", kind: "building" },
  { id: "buses", name: "Buses", category: "Assets", kind: "vehicle" },
  { id: "pubs", name: "Pubs", category: "Assets", kind: "building" },
  { id: "recovery-centre", name: "Recovery Centre", category: "Facilities", kind: "medical" },
  { id: "physio", name: "Physiotherapy & Rehabilitation", category: "Facilities", kind: "medical" },
  { id: "franchise-hq", name: "Franchise HQ", category: "Facilities", kind: "building" },
  { id: "youth-academy", name: "Youth Academy", category: "Facilities", kind: "training" },
  { id: "training-grounds", name: "Training Grounds", category: "Facilities", kind: "training" }
];

export type DesignProfile = { variant: number; title: string; scale: number; roof: number; accent: number; detail: string };
const REGION_DESIGNS: Record<Region, [string, string, string]> = {
  "Metro HQ": ["Glass-and-steel urban", "Compact podium", "High-density contemporary"],
  "Inner Urban": ["Heritage brick frontage", "Narrow urban footprint", "Adaptive-reuse industrial"],
  "Suburban": ["Contemporary suburban", "Brick-and-metal campus", "Community pavilion"],
  "Coastal": ["Salt-resistant coastal", "Lightweight pavilion", "Weatherboard coastal"],
  "Regional": ["Regional civic", "Steel-span practical", "Community sports campus"],
  "Rural": ["Rural utility", "Timber-and-metal", "Low-maintenance homestead"],
  "Remote": ["Remote modular", "Robust elevated", "Self-sufficient outback"]
};
const LEVEL_DESIGNS: Record<Level, [string, string, string]> = {
  "Local Challengers": ["Grassroots basic", "Community standard", "Entry-level modular"],
  "District Challengers": ["District standard", "Expanded community", "Improved club campus"],
  "Regional Challengers": ["Regional performance", "Multi-use complex", "Professional regional"],
  "State Challengers": ["State competition", "High-capacity facility", "Premium sporting"],
  "National Challengers": ["National standard", "Major-event ready", "Broadcast-ready"],
  "International Challengers": ["International performance", "Elite hospitality", "Global event venue"],
  "Elite Challengers": ["Elite signature", "Flagship architecture", "World-class precinct"]
};

export function regionDesigns(region: Region): DesignProfile[] {
  return REGION_DESIGNS[region].map((title, variant) => ({
    variant, title, scale: [0.92, 1, 1.09][variant],
    roof: [0x35443b, 0x202b28, 0x53645b][variant],
    accent: [0x78a83b, 0x9bc94a, 0xc5d6a5][variant],
    detail: "Regional materials, climate response and architectural treatment"
  }));
}
export function levelDesigns(level: Level): DesignProfile[] {
  return LEVEL_DESIGNS[level].map((title, variant) => ({
    variant, title, scale: [0.82, 1, 1.2][variant],
    roof: [0x59645a, 0x35443b, 0x18241f][variant],
    accent: [0x83ad45, 0xa4cf51, 0xc7ff00][variant],
    detail: "Construction capacity, specification and finish"
  }));
}

export function createBuildObject(item: BuildItem, region: Region, level: Level, rv: number, lv: number): THREE.Group {
  const r = regionDesigns(region)[rv], l = levelDesigns(level)[lv], g = new THREE.Group();
  g.name = item.id;
  g.userData = { catalogueId: item.id, itemName: item.name, region, level, regionVariant: rv, levelVariant: lv };
  const scale = r.scale * l.scale;
  const geometryCache = new Map<string, THREE.BufferGeometry>();
  const mat = (color: number, roughness = 0.78, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const wall = mat(region === "Inner Urban" ? 0x9c8877 : 0xb9bdb4);
  const concrete = mat(0x777e78);
  const roof = mat(l.roof, 0.66, 0.12);
  const accent = mat(r.accent, 0.58, 0.08);
  const trim = mat(0x26312d, 0.58, 0.28);
  const glass = mat(0x638b91, 0.2, 0.28);
  const darkGlass = mat(0x263e43, 0.18, 0.35);
  const seat = mat(0x789b43, 0.72);
  const white = mat(0xe4e6df, 0.7);
  const rubber = mat(0x202321, 0.92);
  const wood = mat(0x806447, 0.82);
  const scalePosition = (v: number) => v * scale;
  const add = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, rz = 0) => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(scalePosition(x), scalePosition(y), scalePosition(z));
    mesh.rotation.z = rz;
    mesh.scale.setScalar(scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, rz = 0) => {
    const key = [w,h,d].map(value=>value.toFixed(3)).join(":");
    let geometry=geometryCache.get(key);
    if(!geometry){geometry=createRoundedBoxGeometry(w,h,d);geometryCache.set(key,geometry);}
    return add(geometry,material,x,y,z,rz);
  };
  const cylinder = (x: number, y: number, z: number, radius: number, height: number, material: THREE.Material, segments = 12) =>
    add(new THREE.CylinderGeometry(radius, radius, height, segments), material, x, y, z);
  const sphere = (x: number, y: number, z: number, radius: number, material: THREE.Material) =>
    add(new THREE.SphereGeometry(radius, 12, 8), material, x, y, z);
  const base = (w: number, d: number, y = 0.18) => box(0, y, 0, w, 0.36, d, concrete);
  const windowGrid = (w: number, floors: number, frontZ: number, spacing = 2.6, yStart = 1.8) => {
    const count = Math.max(2, Math.floor(w / spacing));
    for (let floor = 0; floor < floors; floor++) {
      for (let i = 0; i < count; i++) {
        const x = -w / 2 + (i + 0.5) * w / count;
        const windowModule = createWindowAssembly(Math.min(1.5, w / count * 0.62), 1.35, trim, darkGlass, accent);
        windowModule.position.set(scalePosition(x), scalePosition(yStart + floor * 2.55), scalePosition(frontZ));
        windowModule.scale.setScalar(scale);
        windowModule.traverse(child => { const mesh = child as THREE.Mesh; mesh.castShadow = true; mesh.receiveShadow = true; });
        g.add(windowModule);
      }
    }
  };
  const entrance = (z: number, width = 2.4, height = 2.8) => {
    const doorModule = createDoorAssembly(width, height, trim, darkGlass, accent);
    doorModule.position.set(0, scalePosition(height / 2 + 0.38), scalePosition(z));
    doorModule.scale.setScalar(scale);
    g.add(doorModule);
    box(0, 0.55, z + 0.12, width + 0.5, 0.16, 0.48, accent);
    box(0, height + 0.72, z + 0.45, width + 1.6, 0.28, 1.25, roof);
    for (const x of [-width / 2 - 0.55, width / 2 + 0.55]) box(x, height / 2 + 0.38, z + 0.45, 0.18, height + 0.25, 0.18, trim);
  };
  const flatRoof = (w: number, d: number, y: number) => {
    box(0, y, 0, w + 0.7, 0.42, d + 0.7, roof);
    box(0, y + 0.24, 0, w + 0.2, 0.12, d + 0.2, accent);
  };
  const pitchedRoof = (w: number, d: number, y: number) => {
    box(-w / 4, y, 0, w * 0.72, 0.32, d + 0.8, roof, -0.42);
    box(w / 4, y, 0, w * 0.72, 0.32, d + 0.8, roof, 0.42);
    box(0, y + 0.55, 0, 0.28, 0.22, d + 1, trim);
  };
  const lamp = (x: number, z: number, height = 7) => {
    cylinder(x, height / 2, z, 0.09, height, trim, 8);
    box(x, height + 0.12, z, 0.85, 0.22, 0.25, white);
  };
  const fence = (w: number, d: number, y = 1.15) => {
    for (let x = -w / 2; x <= w / 2; x += 2.5) {
      box(x, y, -d / 2, 0.08, y * 2, 0.08, trim);
      box(x, y, d / 2, 0.08, y * 2, 0.08, trim);
    }
    for (let z = -d / 2; z <= d / 2; z += 2.5) {
      box(-w / 2, y, z, 0.08, y * 2, 0.08, trim);
      box(w / 2, y, z, 0.08, y * 2, 0.08, trim);
    }
    box(0, y * 1.7, -d / 2, w, 0.08, 0.08, accent);
    box(0, y * 1.7, d / 2, w, 0.08, 0.08, accent);
  };

  switch (item.id) {
    case "stadium": {
      base(24, 19);
      box(0, 1.0, 0, 22, 1.3, 17, wall);
      for (let tier = 0; tier < 6; tier++) {
        box(0, 1.35 + tier * 0.62, -5.3 + tier * 0.72, 22 - tier * 0.9, 0.42, 5.2, tier % 2 ? accent : seat);
        for (let x = -9.5; x <= 9.5; x += 1.25) box(x, 1.62 + tier * 0.62, -5.3 + tier * 0.72, 0.48, 0.22, 0.42, seat);
      }
      for (const x of [-10, 10]) {
        for (let tier = 0; tier < 5; tier++) box(x, 1.25 + tier * 0.62, 0, 4.8 - tier * 0.55, 0.42, 15 - tier * 1.2, tier % 2 ? seat : accent);
      }
      for (const x of [-9, -4.5, 0, 4.5, 9]) box(x, 5.6, -3.2, 0.22, 0.24, 7, trim);
      box(0, 6.0, -3.2, 21, 0.28, 7.8, roof);
      for (const x of [-10.2, 10.2]) { box(x, 5.1, -3.2, 0.2, 5.5, 0.2, trim); lamp(x, -7.6, 9); }
      box(0, 0.62, 8.9, 13, 0.8, 1.1, wall);
      break;
    }
    case "grandstand": {
      base(18, 12);
      for (let row = 0; row < 7; row++) {
        box(0, 0.85 + row * 0.55, -3.7 + row * 0.72, 16.5 - row * 0.55, 0.42, 4.6, row % 2 ? seat : accent);
        for (let x = -7.4; x <= 7.4; x += 1.35) box(x, 1.05 + row * 0.55, -3.7 + row * 0.72, 0.52, 0.24, 0.42, seat);
      }
      for (const x of [-7.8, -3.9, 0, 3.9, 7.8]) box(x, 5.4, -2.2, 0.2, 0.25, 6.2, trim);
      box(0, 5.75, -2.2, 18, 0.32, 7, roof);
      for (const x of [-8, 8]) box(x, 3.0, -2.2, 0.22, 5.8, 0.22, trim);
      box(0, 1.2, 3.6, 15, 1.8, 0.45, wall);
      break;
    }
    case "clubhouse": {
      base(15, 10);
      box(0, 2.3, 0, 14, 4.1, 9, wall);
      pitchedRoof(14, 9, 4.65);
      for (const x of [-5, -2.5, 2.5, 5]) box(x, 2.5, 4.62, 1.65, 2.1, 0.14, glass);
      entrance(4.7, 2.5, 2.7);
      for (const x of [-6, -3, 0, 3, 6]) box(x, 0.65, 5.8, 0.16, 1.3, 0.16, trim);
      box(0, 1.35, 5.8, 14, 0.18, 2.8, roof);
      box(0, 4.5, 4.7, 5.5, 0.45, 0.18, accent);
      break;
    }
    case "carpark": {
      base(20, 16, 0.1);
      box(0, 0.32, 0, 19.5, 0.16, 15.5, mat(0x424a46, 0.96));
      for (let row = 0; row < 2; row++) {
        const z = row === 0 ? -4.6 : 4.6;
        for (let i = 0; i < 7; i++) {
          const x = -8 + i * 2.55;
          box(x, 0.43, z, 0.08, 0.025, 4.2, white);
        }
      }
      for (const x of [-8, 0, 8]) lamp(x, 0, 5.2);
      for (const x of [-7, 7]) { box(x, 0.58, 0, 1.0, 0.4, 1.2, accent); sphere(x, 0.95, 0, 0.48, mat(0x54734a)); }
      box(0, 0.5, -7.5, 4.2, 0.22, 0.45, trim);
      break;
    }
    case "storage-shed": {
      base(13, 9);
      box(0, 2.2, 0, 12, 4.0, 8, mat(0x9ba49d));
      pitchedRoof(12, 8, 4.45);
      box(0, 1.9, 4.08, 4.2, 3.4, 0.16, trim);
      for (let x = -1.8; x <= 1.8; x += 0.6) box(x, 1.9, 4.2, 0.08, 3.1, 0.08, accent);
      box(-4.2, 1.55, 4.12, 1.5, 2.8, 0.18, darkGlass);
      for (let x = -5; x <= 5; x += 2.5) box(x, 2.3, -4.1, 0.1, 4.2, 0.1, trim);
      break;
    }
    case "scoreboard": {
      base(11, 3, 0.1);
      for (const x of [-4.2, 4.2]) {
        box(x, 3.2, 0, 0.5, 6.2, 0.55, trim);
        box(x, 6.45, 0, 1.0, 0.35, 0.9, accent);
      }
      box(0, 6.3, 0, 9.5, 4.7, 0.65, trim);
      box(0, 6.3, 0.38, 8.8, 4.0, 0.12, darkGlass);
      box(0, 8.8, 0.48, 8.5, 0.2, 0.12, accent);
      for (let x = -3.8; x <= 3.8; x += 0.8) box(x, 4.25, 0.48, 0.22, 0.28, 0.12, white);
      break;
    }
    case "led-screen": {
      base(8, 3, 0.1);
      box(0, 3.3, 0, 0.42, 6.3, 0.48, trim);
      box(0, 6.6, 0, 8.4, 4.6, 0.5, trim);
      box(0, 6.6, 0.3, 7.8, 4.0, 0.1, darkGlass);
      box(0, 6.6, -0.3, 7.8, 4.0, 0.1, darkGlass);
      box(0, 8.95, 0, 8.5, 0.18, 0.58, accent);
      for (const x of [-3.5, 3.5]) box(x, 4.25, 0, 0.16, 0.5, 0.7, white);
      break;
    }
    case "merch-store": {
      base(12, 9);
      box(0, 2.15, 0, 11, 3.8, 8, wall);
      flatRoof(11, 8, 4.25);
      box(0, 2.25, 4.08, 8.4, 3.1, 0.18, glass);
      for (const x of [-4.1, 0, 4.1]) box(x, 2.2, 4.2, 0.16, 3.4, 0.18, trim);
      entrance(4.3, 2.1, 2.6);
      box(0, 4.2, 4.7, 9.8, 0.28, 1.35, accent);
      for (const x of [-3, 0, 3]) box(x, 1.4, 4.55, 0.75, 1.3, 0.1, white);
      break;
    }
    case "leagues-club": {
      base(19, 13);
      box(0, 2.0, 0, 18, 3.4, 12, wall);
      box(0, 5.2, -0.2, 17, 3.0, 10.8, mat(0x9fa9a2));
      flatRoof(18, 12, 7.0);
      windowGrid(16, 1, 6.12, 2.8, 5.1);
      for (const x of [-7, -3.5, 3.5, 7]) box(x, 2.5, 6.1, 2.1, 2.5, 0.14, glass);
      entrance(6.3, 3.2, 2.8);
      box(0, 4.2, 6.9, 12, 0.24, 2.1, accent);
      for (const x of [-6, -2, 2, 6]) cylinder(x, 0.95, 8.1, 0.52, 0.18, wood);
      break;
    }
    case "hotel": {
      base(16, 12);
      box(0, 0.8, 0, 15, 1.2, 11, trim);
      box(0, 7.4, 0, 14, 12.5, 10, wall);
      for (let floor = 0; floor < 5; floor++) {
        for (const x of [-5, -2.5, 0, 2.5, 5]) {
          box(x, 2.6 + floor * 2.35, 5.08, 1.45, 1.45, 0.14, darkGlass);
          box(x, 1.85 + floor * 2.35, 5.35, 1.55, 0.12, 0.7, accent);
        }
      }
      flatRoof(14, 10, 13.9);
      entrance(5.35, 3.2, 3.2);
      for (const x of [-5.5, 5.5]) box(x, 1.7, 5.65, 0.22, 3.4, 0.22, trim);
      break;
    }
    case "apartments": {
      base(16, 12);
      box(0, 5.5, 0, 15, 9.5, 11, mat(0xaeb5af));
      for (let floor = 0; floor < 4; floor++) {
        for (const x of [-5, 0, 5]) {
          box(x, 2.0 + floor * 2.1, 5.62, 2.0, 1.35, 0.14, glass);
          box(x, 1.25 + floor * 2.1, 6.0, 2.4, 0.12, 0.85, trim);
          for (const side of [-1, 1]) box(x + side * 1.15, 1.7 + floor * 2.1, 6.0, 0.08, 0.9, 0.85, accent);
        }
      }
      flatRoof(15, 11, 10.4);
      box(0, 0.95, 5.72, 3.0, 1.8, 0.16, accent);
      break;
    }
    case "buses": {
      base(10, 4, 0.1);
      box(0, 1.55, 0, 9.5, 2.7, 3.2, mat(0xd7dcd5, 0.48, 0.12));
      box(0, 2.65, -0.05, 8.6, 0.95, 3.28, accent);
      for (let x = -3.6; x <= 3.6; x += 1.2) box(x, 2.15, 1.63, 0.9, 1.1, 0.08, darkGlass);
      box(4.78, 1.9, 0.35, 0.12, 1.65, 2.1, glass);
      box(4.85, 0.85, 0, 0.22, 0.35, 2.8, trim);
      for (const x of [-3.2, 3.2]) for (const z of [-1.55, 1.55]) cylinder(x, 0.55, z, 0.62, 0.3, rubber, 16);
      for (const z of [-1.1, 1.1]) box(4.9, 1.55, z, 0.1, 0.35, 0.32, white);
      break;
    }
    case "pubs": {
      base(15, 10);
      box(0, 2.25, 0, 14, 4.0, 9, mat(0x987e62));
      pitchedRoof(14, 9, 4.65);
      box(0, 2.2, 4.62, 5.2, 2.8, 0.16, darkGlass);
      entrance(4.75, 2.1, 2.5);
      for (const x of [-6, -3, 3, 6]) box(x, 1.2, 5.6, 0.16, 2.3, 0.16, wood);
      box(0, 2.4, 5.6, 14, 0.18, 2.2, wood);
      for (const x of [-4, 0, 4]) { cylinder(x, 0.72, 7.0, 0.55, 0.14, wood); cylinder(x, 1.15, 7.0, 0.08, 0.8, trim); }
      break;
    }
    case "recovery-centre": {
      base(17, 12);
      box(0, 2.1, 0, 16, 3.7, 11, mat(0xd0d8d1));
      flatRoof(16, 11, 4.15);
      for (const x of [-6, -2, 2, 6]) box(x, 2.2, 5.62, 2.5, 2.4, 0.14, glass);
      entrance(5.85, 2.5, 2.8);
      box(-4.2, 0.55, -1.8, 5.4, 0.3, 3.2, mat(0x4b8f9a, 0.24));
      for (const x of [-6.5, 6.5]) box(x, 0.55, -4.8, 0.25, 0.55, 0.25, accent);
      break;
    }
    case "physio": {
      base(15, 11);
      box(0, 2.2, 0, 14, 4.0, 10, wall);
      box(0, 4.65, 0, 14.6, 0.28, 10.6, roof);
      for (const x of [-5, -2.5, 2.5, 5]) box(x, 2.35, 5.12, 1.8, 2.5, 0.14, glass);
      entrance(5.3, 2.4, 2.8);
      for (const x of [-4, 0, 4]) {
        box(x, 1.0, -2.2, 1.3, 1.5, 2.0, accent);
        cylinder(x, 1.85, -2.2, 0.18, 0.2, trim);
      }
      break;
    }
    case "franchise-hq": {
      base(17, 12);
      box(0, 3.5, 0, 16, 6.2, 11, darkGlass);
      for (const x of [-6, -3, 0, 3, 6]) box(x, 3.5, 5.62, 0.16, 6.0, 0.16, trim);
      for (const y of [1.5, 3.7, 5.9]) box(0, y, 5.68, 16, 0.12, 0.14, accent);
      flatRoof(16, 11, 6.8);
      entrance(5.9, 3.0, 3.0);
      box(0, 7.4, 5.85, 7.0, 0.55, 0.3, accent);
      for (const x of [-7, 7]) { box(x, 0.75, 7.0, 1.1, 0.25, 1.1, concrete); sphere(x, 1.4, 7.0, 0.7, mat(0x52734b)); }
      break;
    }
    case "youth-academy": {
      base(19, 13);
      box(0, 2.1, -2.0, 17, 3.7, 8.5, wall);
      pitchedRoof(17, 8.5, 4.25);
      for (const x of [-6, -3, 3, 6]) box(x, 2.15, 2.35, 2.0, 2.3, 0.14, glass);
      entrance(2.55, 2.5, 2.7);
      box(0, 0.38, 6.3, 14, 0.28, 4.2, mat(0x496e45));
      for (const x of [-5, 5]) { box(x, 0.9, 6.3, 0.16, 1.2, 0.16, white); box(x, 1.5, 6.3, 2.0, 0.12, 0.12, white); }
      for (const x of [-7, 7]) lamp(x, -5, 5.5);
      break;
    }
    case "training-grounds": {
      base(23, 17, 0.1);
      box(0, 0.28, 0, 22, 0.18, 16, mat(0x4b7946, 0.98));
      for (let z = -7; z <= 7; z += 3.5) box(0, 0.4, z, 21, 0.025, 0.06, white);
      box(0, 0.4, 0, 0.06, 0.025, 15, white);
      for (const x of [-9.5, 9.5]) {
        box(x, 1.0, 0, 0.12, 2.0, 0.12, white);
        box(x, 2.0, 0, 3.0, 0.12, 0.12, white);
        box(x, 1.0, -1.5, 0.12, 2.0, 0.12, white);
        box(x, 1.0, 1.5, 0.12, 2.0, 0.12, white);
      }
      fence(22, 16, 1.0);
      for (const x of [-10, 10]) lamp(x, -7.5, 7);
      box(0, 0.7, 9.2, 8, 1.2, 1.0, roof);
      for (const x of [-2.5, 0, 2.5]) box(x, 1.4, 9.2, 0.16, 1.4, 0.16, trim);
      break;
    }
    default: {
      base(12, 9);
      box(0, 2.5, 0, 11, 4.5, 8, wall);
      flatRoof(11, 8, 4.9);
      windowGrid(10, 1, 4.08);
      entrance(4.3);
    }
  }

  g.userData.designLabel = r.title + " / " + l.title;
  return g;
}
