// Navigation metadata only; never grants membership, ownership or permission.
export const FRANCHISE_GROUPS = [
  { label: "Franchise Overview", items: [
    { id: "overview", label: "Overview", facility: null },
    { id: "news", label: "Franchise Newsroom", facility: null },
  ] },
  { label: "Franchise Management", items: [
    { id: "competitions", label: "Competitions", facility: "clubhouse" },
    { id: "finances", label: "Finances", facility: "clubhouse" },
    { id: "staff", label: "Staff", facility: "clubhouse" },
  ] },
  { label: "Franchise Development", items: [
    { id: "grounds", label: "Grounds", facility: "stadium" },
    { id: "facilities", label: "Facilities", facility: null },
    { id: "assets", label: "Assets", facility: "equipment" },
  ] },
  { label: "Franchise Settings", items: [
    { id: "settings", label: "Settings", facility: null },
  ] },
] as const;
export type FranchiseDestination = typeof FRANCHISE_GROUPS[number]["items"][number]["id"];

export const CLASSIC_LEAGUE_TABS = [
  { id: "news", label: "Newsroom" },
  { id: "chatroom", label: "Chatroom (Coaches Box)" },
  { id: "roster", label: "Roster" },
  { id: "marketplace", label: "Marketplace" },
  { id: "fixture", label: "Fixture" },
  { id: "ladder", label: "Standings" },
  { id: "settings", label: "League Settings" },
] as const;
export const DRAFT_LEAGUE_TABS = [
  { id: "news", label: "Newsroom" },
  { id: "chatroom", label: "Chatroom (Coaches Box)" },
  { id: "roster", label: "Roster" },
  { id: "marketplace", label: "Marketplace" },
  { id: "fixture", label: "Fixture" },
  { id: "ladder", label: "Standings" },
  { id: "settings", label: "League Settings" },
] as const;
export const LEAGUE_STANDINGS = [
  { id: "league", label: "League Standings" },
  { id: "player", label: "Player Award Standings" },
  { id: "coach", label: "Coach Award Standings" },
] as const;
export const DRAFT_MARKETS = [
  { id: "f2f", label: "Franchise-to-Franchise" },
  { id: "rfa", label: "Restricted Free Agents" },
  { id: "fa", label: "Free Agents" },
] as const;
export type ClassicLeagueTab = typeof CLASSIC_LEAGUE_TABS[number]["id"];
export type DraftLeagueTab = typeof DRAFT_LEAGUE_TABS[number]["id"];
export type LeagueStanding = typeof LEAGUE_STANDINGS[number]["id"];
export type DraftMarket = typeof DRAFT_MARKETS[number]["id"];
