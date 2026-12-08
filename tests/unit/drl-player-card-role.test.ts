import { describe, expect, it } from "vitest";
import { isPlayerCardRole, playerCardRoles } from "../../frontend/src/components/drl/player-card-role";

describe("DRL player-card role indicators", () => {
  it("uses the approved three role colours and labels", () => {
    expect(playerCardRoles).toEqual({
      C: { label: "Captain", background: "#FF9500" },
      VC: { label: "Vice Captain", background: "#56B9F2" },
      E: { label: "Emergency", background: "#9333EA" },
    });
    for (const code of ["C", "VC", "E"]) expect(isPlayerCardRole(code)).toBe(true);
  });
  it("never shows a badge for unassigned or invalid roles", () => {
    for (const value of [undefined, null, "", "unassigned", "captain", "toString", "__proto__", 0]) {
      expect(isPlayerCardRole(value)).toBe(false);
    }
  });
});
