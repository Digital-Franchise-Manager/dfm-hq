/** DFM-003C.1 design contract only. No generation or persistence side effects. */
export const IDENTITY_ENGINE_SPEC_VERSION = 1 as const;
export const LOGO_TYPES = [
  {
    "id": "mascot",
    "label": "Mascot",
    "description": "Recognisable character or creature",
    "subStyles": [
      "animal",
      "human-character",
      "mythical-creature",
      "object-character"
    ],
    "rule": "Distinct silhouette, no imitation of existing clubs."
  },
  {
    "id": "wordmark",
    "label": "Wordmark",
    "description": "Full franchise name as the artwork",
    "subStyles": [
      "stacked",
      "horizontal",
      "arched",
      "custom-lettering"
    ],
    "rule": "Both full names must remain legible."
  },
  {
    "id": "lettermark",
    "label": "Lettermark",
    "description": "Two-letter monogram, explicitly requested",
    "subStyles": [
      "interlocking",
      "stacked",
      "side-by-side",
      "woven"
    ],
    "rule": "First initial of each name only; never auto-selected."
  },
  {
    "id": "numerical",
    "label": "Numerical",
    "description": "Meaningful user-selected number",
    "subStyles": [
      "establishment-year",
      "significant-number",
      "number-emblem"
    ],
    "rule": "Never fabricate a founding date or historical significance."
  },
  {
    "id": "geometrical",
    "label": "Geometrical",
    "description": "Constructed abstract geometry",
    "subStyles": [
      "angular",
      "symmetrical",
      "interlocking",
      "radial"
    ],
    "rule": "Readable silhouette at small sizes."
  },
  {
    "id": "geographical",
    "label": "Geographical",
    "description": "Local landscape or regional feature",
    "subStyles": [
      "mountain",
      "river",
      "coast",
      "landmark",
      "landscape"
    ],
    "rule": "Use original artwork; no unverified local or cultural claims."
  },
  {
    "id": "hybrid",
    "label": "Hybrid",
    "description": "Combined symbol, mascot, geography or lettering",
    "subStyles": [
      "mascot-wordmark",
      "symbol-wordmark",
      "geography-symbol",
      "mixed"
    ],
    "rule": "One dominant focal point and consistent visual language."
  },
  {
    "id": "heraldic-crest",
    "label": "Heraldic Crest",
    "description": "Traditional shield and heraldic composition",
    "subStyles": [
      "traditional-shield",
      "quartering",
      "supporters",
      "banner"
    ],
    "rule": "Avoid copying official coats of arms or restricted cultural symbols."
  },
  {
    "id": "heritage-emblem",
    "label": "Heritage Emblem",
    "description": "Historic-inspired club emblem or roundel",
    "subStyles": [
      "roundel",
      "retro-badge",
      "heritage-banner",
      "vintage-seal"
    ],
    "rule": "No invented historical claims."
  },
  {
    "id": "silhouette",
    "label": "Silhouette",
    "description": "Recognisable solid-profile artwork",
    "subStyles": [
      "animal-profile",
      "character-profile",
      "landmark-profile",
      "object-profile"
    ],
    "rule": "Must remain recognisable in a single colour."
  },
  {
    "id": "symbolic",
    "label": "Symbolic",
    "description": "Distinctive object or pictorial symbol",
    "subStyles": [
      "nature",
      "sporting-equipment",
      "celestial",
      "industrial",
      "abstract-symbol"
    ],
    "rule": "Original, legible symbol; no unauthorised marks."
  },
  {
    "id": "minimalist",
    "label": "Minimalist",
    "description": "Reduced form with minimal visual elements",
    "subStyles": [
      "single-shape",
      "negative-space",
      "line-mark",
      "flat-icon"
    ],
    "rule": "Prioritise simplicity and strong recognition."
  }
] as const;
export type LogoType = typeof LOGO_TYPES[number]["id"];
export const BADGE_SHAPES = ["none","shield","european-crest","circle","oval","diamond","hexagon","custom-crest"] as const;
export const BADGE_PATTERNS = ["solid","vertical-split","horizontal-split","diagonal-split","stripes","chevrons","quartered"] as const;
export const ART_STYLES = ["modern","realistic","aggressive","traditional","retro","minimalist","futuristic"] as const;
export const TYPOGRAPHY_STYLES = ["athletic","block","serif","gothic","italic","industrial","script"] as const;
export const NAME_PLACEMENTS = ["above","below","surrounding","integrated","symbol-only"] as const;
export type IdentityPalette = {primary_colour:string;secondary_colour:string;tertiary_colour:string|null;accent_colour:string|null};
export interface LogoDesignRecipe {
  specVersion: typeof IDENTITY_ENGINE_SPEC_VERSION;
  logoType: LogoType;
  subStyle: string;
  artStyle: typeof ART_STYLES[number];
  typographyStyle: typeof TYPOGRAPHY_STYLES[number];
  badgeShape: typeof BADGE_SHAPES[number];
  badgePattern: typeof BADGE_PATTERNS[number] | null;
  namePlacement: typeof NAME_PLACEMENTS[number];
  initialsRequested: boolean;
  mascotSelected: boolean;
  subject: string;
  number: string | null;
  creativeDirection: string;
}
// This is a design recipe, not a request to establish ownership. Names and palette
// must come from the validated franchise draft or authorised persisted identity.
export interface LogoDesignInput {
  primaryName:string;
  secondaryName:string;
  palette:IdentityPalette;
  recipe:LogoDesignRecipe;
}
export const IDENTITY_ASSET_SPECS = [
  {
    "id": "primary",
    "label": "Primary logo",
    "requirement": "required",
    "purpose": "Official franchise identity",
    "aspectRatio": "1:1",
    "preferredRasterWidth": 1024
  },
  {
    "id": "secondary",
    "label": "Secondary logo",
    "requirement": "required",
    "purpose": "Alternative composition from the same master",
    "aspectRatio": "1:1",
    "preferredRasterWidth": 1024
  },
  {
    "id": "wordmark",
    "label": "Wordmark",
    "requirement": "required",
    "purpose": "Full franchise name",
    "aspectRatio": "wide",
    "preferredRasterWidth": 1600
  },
  {
    "id": "simplified",
    "label": "Simplified logo",
    "requirement": "required",
    "purpose": "Fixtures, standings and small screens",
    "aspectRatio": "1:1",
    "preferredRasterWidth": 512
  },
  {
    "id": "mascot",
    "label": "Mascot icon",
    "requirement": "conditional",
    "purpose": "Mascot artwork only when a mascot is selected",
    "aspectRatio": "1:1",
    "preferredRasterWidth": 512
  },
  {
    "id": "lettermark",
    "label": "Lettermark",
    "requirement": "conditional",
    "purpose": "Two initials only on explicit request",
    "aspectRatio": "1:1",
    "preferredRasterWidth": 512
  },
  {
    "id": "monochrome",
    "label": "Monochrome logo",
    "requirement": "required",
    "purpose": "One-colour artwork, with light and dark variants",
    "aspectRatio": "1:1",
    "preferredRasterWidth": 1024
  },
  {
    "id": "watermark",
    "label": "Watermark",
    "requirement": "required",
    "purpose": "Media and stadium overlays",
    "aspectRatio": "1:1",
    "preferredRasterWidth": 1024
  },
  {
    "id": "jersey-crest",
    "label": "Jersey crest",
    "requirement": "required",
    "purpose": "Compact uniform branding",
    "aspectRatio": "1:1",
    "preferredRasterWidth": 512
  },
  {
    "id": "social-icon",
    "label": "Social media icon",
    "requirement": "required",
    "purpose": "Square communications artwork",
    "aspectRatio": "1:1",
    "preferredRasterWidth": 512
  }
] as const;
export type IdentityAssetRole = typeof IDENTITY_ASSET_SPECS[number]["id"];
export type IdentityGenerationMethod = "procedural-svg" | "generative-ai";
export const IDENTITY_JOB_STATES = ["draft","validated","generating","quality-review","awaiting-approval","approved","persisting","published","failed","cancelled"] as const;
export type IdentityJobState = typeof IDENTITY_JOB_STATES[number];
export interface IdentityAssetRecord {
  role:IdentityAssetRole;
  mimeType:"image/svg+xml"|"image/png"|"image/webp";
  width:number;
  height:number;
  sha256:string;
  byteSize:number;
  // Server-owned object identifier, never a client-supplied external URL.
  objectKey:string;
  variant:"standard"|"light"|"dark";
}
export interface IdentityPackManifest {
  specVersion:typeof IDENTITY_ENGINE_SPEC_VERSION;
  generationMethod:IdentityGenerationMethod;
  engineVersion:string;
  recipeVersion:number;
  assets:readonly IdentityAssetRecord[];
}
// Catalogue rule helper only. Publication requires independent server validation,
// verified checksums, provenance, quality control and authenticated approval.
export function requiredIdentityAssetRoles(recipe:Pick<LogoDesignRecipe,"logoType"|"mascotSelected"|"initialsRequested">):IdentityAssetRole[] {
  return IDENTITY_ASSET_SPECS.filter(asset=>asset.requirement==="required" ||
    (asset.id==="mascot" && (recipe.logoType==="mascot" || recipe.mascotSelected)) ||
    (asset.id==="lettermark" && recipe.initialsRequested)).map(asset=>asset.id);
}
export function logoRecipeIssues(recipe:LogoDesignRecipe):string[] {
  const errors:string[]=[];
  const type=LOGO_TYPES.find(item=>item.id===recipe.logoType);
  if(recipe.specVersion!==IDENTITY_ENGINE_SPEC_VERSION)errors.push("Unsupported design version.");
  if(!type || !(type.subStyles as readonly string[]).includes(recipe.subStyle))errors.push("Choose a supported logo type and sub-style.");
  if(!ART_STYLES.includes(recipe.artStyle)||!TYPOGRAPHY_STYLES.includes(recipe.typographyStyle)||
     !BADGE_SHAPES.includes(recipe.badgeShape)||!NAME_PLACEMENTS.includes(recipe.namePlacement))errors.push("Unsupported design option.");
  if(recipe.badgeShape==="none"?recipe.badgePattern!==null:recipe.badgePattern===null||!BADGE_PATTERNS.includes(recipe.badgePattern))errors.push("Choose a badge pattern only when a badge is selected.");
  if(recipe.logoType==="lettermark"&&!recipe.initialsRequested)errors.push("Lettermark requires an explicit initials request.");
  if(recipe.logoType==="numerical" && (!recipe.number || !/^[0-9]{1,6}$/.test(recipe.number)))errors.push("Enter a meaningful number of 1–6 digits.");
  if(recipe.logoType!=="numerical" && recipe.number!==null)errors.push("Number is only applicable to numerical designs.");
  if(recipe.subject.length>120 || recipe.creativeDirection.length>500)errors.push("Design description exceeds the allowed length.");
  if(/[\u0000-\u001f\u007f]/.test(recipe.subject)||/[\u0000-\u001f\u007f]/.test(recipe.creativeDirection))errors.push("Control characters are not permitted.");
  return errors;
}
