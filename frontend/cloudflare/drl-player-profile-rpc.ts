import {
  achievementCardCodes, playerStatKeys
} from "../../packages/contracts/src/drl-player-profile";
import type {
  AchievementCardCode, PlayerStats
} from "../../packages/contracts/src/drl-player-profile";

type PlayerProfileRow = {
  drl_player_id: number; first_name: string; last_name: string;
  storage_object_path: string | null; photo_alt: string | null;
  current_club_name: string | null; career_appearances: number | null;
  achievement_cards: AchievementCardCode[];
  stats: PlayerStats;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
const isNullableString = (value: unknown): value is string | null =>
  value === null || typeof value === "string";
const isNullableNumber = (value: unknown): value is number | null =>
  value === null || (typeof value === "number" && Number.isFinite(value));
const isAchievementCard = (value: unknown): value is AchievementCardCode =>
  achievementCardCodes.some((code) => code === value);

// Club and career/card fields were added after the original RPC. An older
// staging migration may omit them, but populated fields must match the contract.
export function parsePlayerProfileRows(value: unknown): PlayerProfileRow[] | null {
  if (!Array.isArray(value) || value.length > 1000) return null;
  const results: PlayerProfileRow[] = [];
  const ids = new Set<number>();
  for (const row of value) {
    if (!isRecord(row) ||
        typeof row.drl_player_id !== "number" || !Number.isSafeInteger(row.drl_player_id) ||
        row.drl_player_id <= 0 || ids.has(row.drl_player_id) ||
        typeof row.first_name !== "string" || typeof row.last_name !== "string" ||
        !isNullableString(row.storage_object_path) || !isNullableString(row.photo_alt)) return null;
    const stats = {} as PlayerStats;
    for (const key of playerStatKeys) {
      const stat = row[key];
      if (!isNullableNumber(stat)) return null;
      stats[key] = stat;
    }
    const club = row.current_club_name === undefined ? null : row.current_club_name;
    const career = row.career_appearances === undefined ? null : row.career_appearances;
    const cards = row.achievement_cards === undefined ? null : row.achievement_cards;
    if (!isNullableString(club) ||
        !isNullableNumber(career) || (career !== null && (!Number.isSafeInteger(career) || career < 0)) ||
        (cards !== null && (!Array.isArray(cards) || !cards.every(isAchievementCard)))) return null;
    ids.add(row.drl_player_id);
    results.push({
      drl_player_id: row.drl_player_id, first_name: row.first_name, last_name: row.last_name,
      storage_object_path: row.storage_object_path, photo_alt: row.photo_alt,
      current_club_name: club, career_appearances: career,
      achievement_cards: Array.isArray(cards) ? [...new Set<AchievementCardCode>(cards)] : [],
      stats
    });
  }
  return results;
}
