export const starterRegions = ["NSW", "VIC", "QLD", "SA", "WA", "TAS", "ACT", "NT", "NZ", "OTHER"] as const;
export const starterMascots = ["falcon", "dingo", "orca"] as const;
export const starterLogos = ["shield", "roundel"] as const;
export type StarterIdentity = {
  primary_name: string; secondary_name: string; abbreviated_name: string;
  primary_colour: string; secondary_colour: string;
  region: (typeof starterRegions)[number];
  mascot: (typeof starterMascots)[number];
  logo: (typeof starterLogos)[number];
};

export type StarterFranchise = StarterIdentity & {
  id: string;
  venue: { tier: "community-ground"; grid_width: number; grid_height: number };
  wallet: { unit: "DFM_CREDIT"; balance: number };
  progression: { level: number; xp: number };
};

const identityFields = [
  "primary_name", "secondary_name", "abbreviated_name", "primary_colour",
  "secondary_colour", "region", "mascot", "logo"
] as const;

export const isFranchiseUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isName = (value: unknown, max: number): value is string =>
  typeof value === "string" && value === value.trim() && [...value].length >= 2 &&
  [...value].length <= max && !/\p{Cc}/u.test(value);
const isColour = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/.test(value);
const matches = <T extends string>(choices: readonly T[], value: unknown): value is T =>
  choices.some((item) => item === value);

export function parseStarterIdentity(input: unknown, exact = true): StarterIdentity | null {
  if (!isRecord(input) || (exact && (Object.keys(input).length !== identityFields.length ||
      !identityFields.every((field) => Object.hasOwn(input, field))))) return null;
  const { primary_name, secondary_name, abbreviated_name, primary_colour, secondary_colour,
    region, mascot, logo } = input;
  if (!isName(primary_name, 40) || !isName(secondary_name, 32) ||
      typeof abbreviated_name !== "string" || !/^[A-Z0-9]{2,4}$/.test(abbreviated_name) ||
      !isColour(primary_colour) || !isColour(secondary_colour) || primary_colour === secondary_colour ||
      !matches(starterRegions, region) || !matches(starterMascots, mascot) || !matches(starterLogos, logo)) return null;
  return { primary_name, secondary_name, abbreviated_name, primary_colour, secondary_colour, region, mascot, logo };
}

export function parseStarterFranchise(input: unknown): StarterFranchise | null {
  if (!isRecord(input) || !isFranchiseUuid(input.id)) return null;
  const identity = parseStarterIdentity(input, false);
  const { venue, wallet, progression } = input;
  const natural = (value: unknown, minimum: number): value is number =>
    typeof value === "number" && Number.isSafeInteger(value) && value >= minimum;
  if (!identity || !isRecord(venue) || !isRecord(wallet) || !isRecord(progression) ||
      venue.tier !== "community-ground" || !natural(venue.grid_width, 1) || !natural(venue.grid_height, 1) ||
      wallet.unit !== "DFM_CREDIT" || !natural(wallet.balance, 0) ||
      !natural(progression.level, 1) || !natural(progression.xp, 0)) return null;
  return {
    ...identity, id: input.id,
    venue: { tier: venue.tier, grid_width: venue.grid_width, grid_height: venue.grid_height },
    wallet: { unit: wallet.unit, balance: wallet.balance },
    progression: { level: progression.level, xp: progression.xp }
  };
}
