/**
 * CIEDE2000 colour-difference utilities for Starter Precinct visual QA.
 *
 * Inputs to deltaE2000 are CIE L*a*b* values measured or derived under the
 * same declared reference illuminant/observer. This module does not estimate
 * spectral reflectance or predict appearance under arbitrary game lighting.
 */

export type LabColor = Readonly<{ L: number; a: number; b: number }>;

export type CIEDE2000Components = Readonly<{
  deltaLPrime: number;
  deltaCPrime: number;
  deltaHPrime: number;
  weightingL: number;
  weightingC: number;
  weightingH: number;
  rotationTerm: number;
  deltaE: number;
}>;

const DEG = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const G7 = 25 ** 7;

function assertLab(color: LabColor, label: string): void {
  for (const key of ["L", "a", "b"] as const) {
    if (!Number.isFinite(color[key])) {
      throw new TypeError(`${label}.${key} must be a finite number`);
    }
  }
}

function chroma(a: number, b: number): number {
  return Math.hypot(a, b);
}

function hueAngle(a: number, b: number): number {
  if (a === 0 && b === 0) return 0;
  return (Math.atan2(b, a) * RAD_TO_DEG + 360) % 360;
}

function meanHue(h1: number, h2: number, c1: number, c2: number): number {
  if (c1 * c2 === 0) return h1 + h2;
  const difference = Math.abs(h1 - h2);
  if (difference <= 180) return (h1 + h2) / 2;
  return h1 + h2 < 360
    ? (h1 + h2 + 360) / 2
    : (h1 + h2 - 360) / 2;
}

function hueDifference(h1: number, h2: number, c1: number, c2: number): number {
  if (c1 * c2 === 0) return 0;
  const difference = h2 - h1;
  if (Math.abs(difference) <= 180) return difference;
  return difference > 180 ? difference - 360 : difference + 360;
}

export function ciede2000Components(
  first: LabColor,
  second: LabColor,
  kL = 1,
  kC = 1,
  kH = 1
): CIEDE2000Components {
  assertLab(first, "first");
  assertLab(second, "second");
  if (![kL, kC, kH].every(Number.isFinite) || kL <= 0 || kC <= 0 || kH <= 0) {
    throw new RangeError("CIEDE2000 parametric factors must be finite and greater than zero");
  }

  const C1 = chroma(first.a, first.b);
  const C2 = chroma(second.a, second.b);
  const meanC = (C1 + C2) / 2;
  const meanC7 = meanC ** 7;
  const G = 0.5 * (1 - Math.sqrt(meanC7 / (meanC7 + G7)));

  const a1Prime = (1 + G) * first.a;
  const a2Prime = (1 + G) * second.a;
  const C1Prime = chroma(a1Prime, first.b);
  const C2Prime = chroma(a2Prime, second.b);
  const h1Prime = hueAngle(a1Prime, first.b);
  const h2Prime = hueAngle(a2Prime, second.b);

  const deltaLPrime = second.L - first.L;
  const deltaCPrime = C2Prime - C1Prime;
  const deltaHue = hueDifference(h1Prime, h2Prime, C1Prime, C2Prime);
  const deltaHPrime = 2 * Math.sqrt(C1Prime * C2Prime) * Math.sin((deltaHue / 2) * DEG);

  const meanLPrime = (first.L + second.L) / 2;
  const meanCPrime = (C1Prime + C2Prime) / 2;
  const meanHuePrime = meanHue(h1Prime, h2Prime, C1Prime, C2Prime);

  const T =
    1 -
    0.17 * Math.cos((meanHuePrime - 30) * DEG) +
    0.24 * Math.cos(2 * meanHuePrime * DEG) +
    0.32 * Math.cos((3 * meanHuePrime + 6) * DEG) -
    0.20 * Math.cos((4 * meanHuePrime - 63) * DEG);

  const deltaTheta = 30 * Math.exp(-(((meanHuePrime - 275) / 25) ** 2));
  const meanCPrime7 = meanCPrime ** 7;
  const rotationChroma = 2 * Math.sqrt(meanCPrime7 / (meanCPrime7 + G7));
  const rotationTerm = -Math.sin(2 * deltaTheta * DEG) * rotationChroma;

  const weightingL =
    1 + (0.015 * (meanLPrime - 50) ** 2) /
      Math.sqrt(20 + (meanLPrime - 50) ** 2);
  const weightingC = 1 + 0.045 * meanCPrime;
  const weightingH = 1 + 0.015 * meanCPrime * T;

  const l = deltaLPrime / (kL * weightingL);
  const c = deltaCPrime / (kC * weightingC);
  const h = deltaHPrime / (kH * weightingH);
  const deltaE = Math.sqrt(Math.max(0, l * l + c * c + h * h + rotationTerm * c * h));

  return {
    deltaLPrime,
    deltaCPrime,
    deltaHPrime,
    weightingL,
    weightingC,
    weightingH,
    rotationTerm,
    deltaE
  };
}

export function deltaE2000(first: LabColor, second: LabColor): number {
  return ciede2000Components(first, second).deltaE;
}

/** Convert an sRGB triplet (0–255) to CIE L*a*b* using D65/2°.
 *  Values must represent a calibrated display/render capture or a defined
 *  material sample; this conversion alone is not a substitute for measurement.
 */
export function sRGBToLab(red: number, green: number, blue: number): LabColor {
  const channels = [red, green, blue];
  if (!channels.every((value) => Number.isFinite(value) && value >= 0 && value <= 255)) {
    throw new RangeError("sRGB channels must be finite values from 0 to 255");
  }

  const linear = channels.map((value) => {
    const encoded = value / 255;
    return encoded <= 0.04045
      ? encoded / 12.92
      : ((encoded + 0.055) / 1.055) ** 2.4;
  });
  const [r, g, b] = linear;

  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) * 100;
  const y = (0.2126729 * r + 0.7151522 * g + 0.0721750 * b) * 100;
  const z = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) * 100;

  const f = (value: number) => {
    const ratio = value > 0.008856451679 ? Math.cbrt(value) : 7.787037037 * value + 16 / 116;
    return ratio;
  };
  const fx = f(x / 95.047);
  const fy = f(y / 100);
  const fz = f(z / 108.883);

  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz)
  };
}
