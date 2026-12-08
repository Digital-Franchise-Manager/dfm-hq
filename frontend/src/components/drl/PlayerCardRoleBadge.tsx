import { isPlayerCardRole, playerCardRoles } from "./player-card-role";
import "./PlayerCardRoleBadge.css";

// Only receive the active user's verified squad role, never an NRL profile role.
export function PlayerCardRoleBadge({ role }: { role?: unknown }) {
  if (!isPlayerCardRole(role)) return null;
  const definition = playerCardRoles[role];
  return <span className="drl-role-badge" role="img" aria-label={definition.label}
    title={definition.label} style={{ backgroundColor: definition.background }}>
    <span aria-hidden="true" className={role === "VC" ? "drl-role-letters drl-role-letters-vc" : "drl-role-letters"}>{role}</span>
  </span>;
}
