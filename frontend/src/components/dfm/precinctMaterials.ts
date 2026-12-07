import {
  CanvasTexture,
  EquirectangularReflectionMapping,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace
} from "three";

export function precinctRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function texture(width: number, height: number, paint: (x: number, y: number) => number[], color: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [red, green, blue] = paint(x, y);
      image.data.set([red!, green!, blue!, 255], (y * width + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  const result = new CanvasTexture(canvas);
  if (color) result.colorSpace = SRGBColorSpace;
  return result;
}

const surfaceProfiles = {
  grass: { grain: 51, mottling: 10, tile: 3, bump: 0.027, roughness: 0.92 },
  asphalt: { grain: 58, mottling: 16, tile: 2, bump: 0.023, roughness: 0.92 },
  concrete: { grain: 23, mottling: 7, tile: 3, bump: 0.004, roughness: 0.85 },
  brick: { grain: 20, mottling: 11, tile: 1.6, bump: 0.045, roughness: 0.88 },
  roofing: { grain: 10, mottling: 9, tile: 2, bump: 0.035, roughness: 0.53 }
};

type Surface = keyof typeof surfaceProfiles;

export function createPrecinctMaterials(anisotropy: number) {
  const maps = new Map<Surface, { albedo: any; height: any }>();
  const surface = (kind: Surface, color: string) => {
    const profile = surfaceProfiles[kind];
    let pair = maps.get(kind);
    if (!pair) {
      const size = 256;
      const random = precinctRandom(74619);
      const relief = new Float32Array(size * size);
      const variation = new Float32Array(size * size);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const index = y * size + x;
          const u = x * Math.PI / 128;
          const v = y * Math.PI / 128;
          const wave = 0.52 * Math.sin(3 * u + 2 * v)
            + 0.31 * Math.cos(5 * u - 3 * v) + 0.17 * Math.sin(8 * u + 5 * v);
          const noise = random() - 0.5;
          const brickRow = Math.floor(y / 16);
          const mortar = y % 16 < 2 || (x + (brickRow % 2) * 16) % 32 < 2;
          const seam = kind === "brick" && mortar;
          const rib = kind === "roofing" ? Math.pow((1 + Math.cos(x * Math.PI / 16)) / 2, 7) : 0;
          relief[index] = 128 + noise * profile.grain + rib * 95 - (seam ? 100 : 0);
          variation[index] = 225 + noise * profile.grain + wave * profile.mottling - rib * 37;
          if (seam) variation[index] += 13;
        }
      }
      const albedo = texture(size, size, (x, y) => Array(3).fill(variation[y * size + x]), true);
      const height = texture(size, size, (x, y) => Array(3).fill(relief[y * size + x]), false);
      for (const map of [albedo, height]) {
        map.wrapS = map.wrapT = RepeatWrapping;
        map.anisotropy = Math.min(anisotropy, 8);
        const tilesPerMetre = 1 / profile.tile;
        map.repeat.set(tilesPerMetre, kind === "brick" ? tilesPerMetre * 2 : tilesPerMetre);
      }
      pair = { albedo, height };
      maps.set(kind, pair);
    }
    return new MeshStandardMaterial({
      color,
      map: pair.albedo,
      bumpMap: pair.height,
      bumpScale: profile.bump,
      roughness: profile.roughness,
      metalness: kind === "roofing" ? 0.28 : 0
    });
  };

  return {
    surface,
    dispose() {
      for (const { albedo, height } of maps.values()) {
        albedo.dispose();
        height.dispose();
      }
    }
  };
}

export function createPrecinctSky() {
  const width = 512;
  const height = 256;
  const sky = texture(width, height, (x, y) => {
    const longitude = x / width * Math.PI * 2;
    const elevation = (0.5 - y / height) * Math.PI;
    const gradient = Math.pow(Math.max(0, Math.sin(elevation)), 0.55);
    const haze = Math.exp(-Math.abs(elevation) * 9);
    const cloud = Math.sin(5 * longitude + 8 * elevation)
      + 0.55 * Math.sin(13 * longitude - 22 * elevation)
      + 0.3 * Math.sin(27 * longitude + 31 * elevation);
    const cloudCover = Math.max(0, Math.min(1, (cloud - 0.65) * 0.53))
      * Math.max(0, Math.sin(elevation * 2)) * 0.62;
    const daylight = elevation >= 0
      ? [196 - 100 * gradient, 217 - 60 * gradient, 228 - 21 * gradient]
      : [114 + 82 * haze, 124 + 93 * haze, 112 + 116 * haze];
    return daylight.map(channel => channel + (245 - channel) * cloudCover);
  }, true);
  sky.mapping = EquirectangularReflectionMapping;
  return sky;
}

export function createClubhouseSign(name="CLUBHOUSE", primary="#303a33", secondary="#818870") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext("2d")!;
  context.fillStyle = primary;
  context.fillRect(0, 0, 512, 128);
  context.strokeStyle = secondary;
  context.lineWidth = 3;
  context.strokeRect(10, 10, 492, 108);
  context.fillStyle = "#eee9d7";
  context.font = "bold 46px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(name.toUpperCase(), 256, 66, 476);
  const sign = new CanvasTexture(canvas);
  sign.colorSpace = SRGBColorSpace;
  return sign;
}
