export type DraftModule = "draft" | "draft-order" | "squad" | "trade" | "waiver" | "points" | "ladder" | "awards" | "odds" | "newsroom" | "lockout";
export type DraftPlayer = { id: string; name: string; club: string; primaryPosition: string; secondaryPositions: string[]; status: "available" | "owned" | "unavailable"; };
export type DraftRound = { round: number; stage: "regular-season" | "finals"; };
export const DRAFT_ROUNDS: DraftRound[] = Array.from({ length: 27 }, (_, index) => ({ round: index + 1, stage: index < 23 ? "regular-season" : "finals" }));
export const DRAFT_POSITIONS = ["WFB", "CTR", "HLF", "EDG", "MID", "HOK"] as const;
export const DRAFT_ENGINE_MODULES: { id: DraftModule; label: string }[] = [
  { id: "draft", label: "Draft Engine" }, { id: "draft-order", label: "Draft Order" }, { id: "squad", label: "Squad Engine" },
  { id: "trade", label: "Trade Engine" }, { id: "waiver", label: "Waiver Engine" }, { id: "points", label: "Points Engine" },
  { id: "ladder", label: "Ladder Engine" }, { id: "awards", label: "Awards Engine" }, { id: "odds", label: "Odds Engine" },
  { id: "newsroom", label: "Newsroom" }, { id: "lockout", label: "Lockout Engine" }
];