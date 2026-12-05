// Wire response shared by the Cloudflare Worker and player profile screen.
export const playerStatKeys = [
  "appearances", "tries", "try_assists", "points", "tackles", "tackle_efficiency",
  "metres_gained", "line_breaks", "errors", "penalties_conceded"
] as const;
export type PlayerStats = Record<(typeof playerStatKeys)[number], number | null>;
export const achievementCardCodes = [
  "state_of_origin_blue", "state_of_origin_burgundy", "gold", "silver", "bronze"
] as const;
export type AchievementCardCode = (typeof achievementCardCodes)[number];
export type PlayerProfile = {
  drl_player_id: number; first_name: string; last_name: string;
  team_name: string | null; position: string | null; photo_url: string | null;
  photo_alt: string | null; photo_kind: "verified_action_photo" | null;
  career_appearances: number | null;
  achievement_cards: AchievementCardCode[];
  stats: PlayerStats;
};
export type PlayerFeed = { season: number; players: PlayerProfile[]; source_status: "connected" };
