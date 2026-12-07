import { describe, expect, it } from "vitest";
import { FRANCHISE_GROUPS, CLASSIC_LEAGUE_TABS, DRAFT_LEAGUE_TABS, LEAGUE_STANDINGS, DRAFT_MARKETS } from "../../frontend/src/dfm/navigation/sitemap";

describe("DFM sitemap destinations", () => {
  it("maps every franchise group with unique destinations", () => {
    const ids = FRANCHISE_GROUPS.flatMap(group => group.items.map(item => item.id));
    expect(ids).toEqual(["overview","news","competitions","finances","staff","grounds","facilities","assets","settings"]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("preserves complete selected-league navigation in each mode", () => {
    for (const tabs of [CLASSIC_LEAGUE_TABS,DRAFT_LEAGUE_TABS]) {
      expect(tabs.map(tab=>tab.id)).toEqual(["news","chatroom","roster","marketplace","fixture","ladder","settings"]);
    }
    expect(CLASSIC_LEAGUE_TABS).not.toBe(DRAFT_LEAGUE_TABS);
  });
  it("keeps league awards separate from overall rankings", () => {
    expect(LEAGUE_STANDINGS.map(item=>item.id)).toEqual(["league","player","coach"]);
  });
  it("defines Draft-only market categories", () => {
    expect(DRAFT_MARKETS.map(item=>item.id)).toEqual(["f2f","rfa","fa"]);
  });
});
