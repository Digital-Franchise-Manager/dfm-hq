// Visual contract mirrored by dfm_private.drl_player_card_role_definitions.
export const playerCardRoles = {
  C: { label: "Captain", background: "#FF9500" },
  VC: { label: "Vice Captain", background: "#56B9F2" },
  E: { label: "Emergency", background: "#9333EA" },
} as const;
export type PlayerCardRole = keyof typeof playerCardRoles;
export function isPlayerCardRole(value: unknown): value is PlayerCardRole {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(playerCardRoles, value);
}
