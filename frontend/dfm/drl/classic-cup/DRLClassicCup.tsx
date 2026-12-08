import React, { useEffect, useState } from "react";
import { CLASSIC_LEAGUE_TABS, LEAGUE_STANDINGS, type ClassicLeagueTab, type LeagueStanding } from "../../../src/dfm/navigation/sitemap";
import { LeagueLadderPanel, OverallRankingsPanel, type RankingScope } from "./core/ladder_engine";
import { LockoutNotice } from "./core/lockout_engine";
import { ClassicCupNewsroomPanel, LeagueNewsPanel } from "./core/newsroom";
import { PlayerProfilePanel, RosterPanel } from "./core/squad_engine";
import { MarketplacePanel, TradeStatus } from "./core/trade_engine";
import { listDrlLeagues, type DrlLeagueSummary } from "../../../src/utils/drlNewsroomClient";
import "./DRLClassicCup.css";

type Screen = "dashboard" | "newsroom" | "roster" | "marketplace" | "rankings" | "leagues" | "active-leagues" | "create-league" | "join-leagues" | "league" | "setup-league" | "public-leagues";
type LeagueTab = ClassicLeagueTab;

type Props = { onExit: () => void };

const leagueTabs = CLASSIC_LEAGUE_TABS;

export default function DRLClassicCup({ onExit }: Props) {
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [leagueTab, setLeagueTab] = useState<LeagueTab>("news");
  const [standing, setStanding] = useState<LeagueStanding>("league");
  const [privacy, setPrivacy] = useState<"private" | "public">("private");
  const [rankingScope, setRankingScope] = useState<RankingScope>("AUS");
  const [leagueName, setLeagueName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [leagueSearch, setLeagueSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [fixtureRound, setFixtureRound] = useState(1);
  const [fixtureTouchStart, setFixtureTouchStart] = useState<number | null>(null);
  const [activeLeagues, setActiveLeagues] = useState<DrlLeagueSummary[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<DrlLeagueSummary | null>(null);
  const [loadingLeagues, setLoadingLeagues] = useState(false);
  const [leagueLoadError, setLeagueLoadError] = useState("");
  const fixtureSwipeProps = { onTouchStart: (event: React.TouchEvent<HTMLElement>) => setFixtureTouchStart(event.touches[0]?.clientX ?? null), onTouchEnd: (event: React.TouchEvent<HTMLElement>) => { if (fixtureTouchStart === null) return; const delta = (event.changedTouches[0]?.clientX ?? fixtureTouchStart) - fixtureTouchStart; if (Math.abs(delta) > 55) setFixtureRound((round) => Math.max(1, Math.min(30, round + (delta < 0 ? 1 : -1)))); setFixtureTouchStart(null); } };

  const navigate = (next: Screen) => { setNotice(""); setScreen(next); };
  const openLeague = (league: DrlLeagueSummary) => { setSelectedLeague(league); setLeagueTab("news"); setStanding("league"); navigate("league"); };

  useEffect(() => {
    if (screen !== "active-leagues") return;
    let cancelled = false;
    setActiveLeagues([]);
    setSelectedLeague(null);
    setLoadingLeagues(true);
    setLeagueLoadError("");
    listDrlLeagues("classic").then((leagues) => {
      if (!cancelled) setActiveLeagues(leagues);
    }).catch((error: unknown) => {
      if (!cancelled) setLeagueLoadError(error instanceof Error ? error.message : "Unable to load Classic leagues.");
    }).finally(() => {
      if (!cancelled) setLoadingLeagues(false);
    });
    return () => { cancelled = true; };
  }, [screen]);
  const goBack = () => {
    if (screen === "dashboard") { onExit(); return; }
    if (screen === "active-leagues" || screen === "create-league" || screen === "join-leagues") { navigate("leagues"); return; }
    if (screen === "setup-league") { navigate("create-league"); return; }
    if (screen === "public-leagues") { navigate("join-leagues"); return; }
    if (screen === "league") { setSelectedLeague(null); navigate("active-leagues"); return; }
    navigate("dashboard");
  };

  const header = <header className="drlcc-header">
    <button type="button" className="drlcc-back" onClick={goBack}>
      <span aria-hidden="true">←</span>{screen === "dashboard" ? "DRL DASHBOARD" : screen === "active-leagues" || screen === "create-league" || screen === "join-leagues" ? "LEAGUES" : screen === "league" ? "ACTIVE LEAGUES" : "CLASSIC CUP HOME"}
    </button>
    <div className="drlcc-brand"><span>DRL</span><strong>CLASSIC CUP</strong></div>
    <span className="drlcc-season">CLASSIC COMPETITION</span>
  </header>;

  let content: React.ReactNode;

  if (screen === "dashboard") {
    content = <>
      <section className="drlcc-hero"><div><span className="drlcc-kicker">DIGITAL RUGBY LEAGUE</span><h1>CLASSIC <em>CUP.</em></h1><p>Your Classic Cup team, player market, rankings and leagues.</p></div><div className="drlcc-hero-mark">CC</div></section>
      <div className="drlcc-dashboard-grid">
        <button type="button" className="drlcc-destination" onClick={() => navigate("roster")}><span>01 / TEAM MANAGEMENT</span><strong>ROSTER</strong><small>Manage your 21-player squad</small><b>OPEN ROSTER ↗</b></button>
        <button type="button" className="drlcc-destination" onClick={() => navigate("marketplace")}><span>02 / PLAYER ACQUISITION</span><strong>MARKETPLACE</strong><small>Research eligible Classic players</small><b>OPEN MARKETPLACE ↗</b></button>
        <button type="button" className="drlcc-destination" onClick={() => navigate("rankings")}><span>03 / PLATFORM COMPETITION</span><strong>OVERALL RANKINGS</strong><small>Club · State · AUS</small><b>VIEW RANKINGS ↗</b></button>
        <button type="button" className="drlcc-destination" onClick={() => navigate("newsroom")}><span>05 / NEWS &amp; AWARDS</span><strong>DRL CLASSIC NEWSROOM</strong><small>NRL news and player award recognition</small><b>OPEN NEWSROOM ↗</b></button>
        <button type="button" className="drlcc-destination drlcc-destination-featured" onClick={() => navigate("leagues")}><span>04 / LEAGUE MANAGEMENT</span><strong>LEAGUES</strong><small>Active, create and join leagues</small><b>MANAGE LEAGUES ↗</b></button>
      </div>
    </>;
  } else if (screen === "newsroom") {
    content = <ClassicCupNewsroomPanel />;
  } else if (screen === "roster") {
    content = <><div className="drlcc-page-title"><span>CLASSIC CUP / TEAM MANAGEMENT</span><h1>MY ROSTER</h1><p>Starting 13 · Interchange 4 · Emergencies 4</p></div><div className="drlcc-two-column"><RosterPanel onPlayerSelect={() => setNotice("Player details require the connected roster feed.")} /><PlayerProfilePanel /></div><LockoutNotice context="Swap and trade actions" /><TradeStatus /></>;
  } else if (screen === "marketplace") {
    content = <><div className="drlcc-page-title"><span>CLASSIC CUP / PLAYER ACQUISITION</span><h1>MARKETPLACE</h1><p>Search and compare eligible players before making a roster decision.</p></div><MarketplacePanel /><LockoutNotice context="Marketplace acquisitions" /></>;
  } else if (screen === "rankings") {
    content = <><div className="drlcc-page-title"><span>CLASSIC CUP / COMPETITION</span><h1>OVERALL RANKINGS</h1><p>All participating Classic Cup users, organised by ranking scope.</p></div><OverallRankingsPanel scope={rankingScope} onScopeChange={setRankingScope} /></>;
  } else if (screen === "leagues") {
    content = <><div className="drlcc-page-title"><span>CLASSIC CUP / LEAGUE MANAGEMENT</span><h1>LEAGUES</h1><p>Manage your Classic Cup league participation.</p></div><div className="drlcc-dashboard-grid drlcc-league-options">
      <button type="button" className="drlcc-destination" onClick={() => navigate("active-leagues")}><span>01 / YOUR COMPETITIONS</span><strong>ACTIVE LEAGUES</strong><small>View leagues you currently belong to</small><b>VIEW ACTIVE LEAGUES ↗</b></button>
      <button type="button" className="drlcc-destination" onClick={() => navigate("create-league")}><span>02 / COMMISSIONER</span><strong>CREATE LEAGUES</strong><small>Set up a new Classic Cup league</small><b>CREATE A LEAGUE ↗</b></button>
      <button type="button" className="drlcc-destination" onClick={() => navigate("join-leagues")}><span>03 / FIND A COMPETITION</span><strong>JOIN LEAGUES</strong><small>Find an eligible public or private league</small><b>FIND A LEAGUE ↗</b></button>
    </div></>;
  } else if (screen === "active-leagues") {
    content = <><div className="drlcc-page-title"><span>CLASSIC CUP / AUTHENTICATED MEMBERSHIPS</span><h1>ACTIVE LEAGUES</h1><p>Only leagues attached to your signed-in account are listed.</p></div>
      {loadingLeagues && <div className="drlcc-empty"><strong>LOADING CLASSIC LEAGUES</strong><p>Checking your authenticated league memberships.</p></div>}
      {leagueLoadError && <div className="drlcc-empty" role="alert"><strong>LEAGUES COULD NOT BE LOADED</strong><p>{leagueLoadError}</p></div>}
      {!loadingLeagues && !leagueLoadError && activeLeagues.length === 0 && <div className="drlcc-empty"><strong>NO ACTIVE CLASSIC LEAGUES</strong><p>No active Classic Cup league memberships were found for this account.</p></div>}
      <div className="drlcc-dashboard-grid">{activeLeagues.map((league) => <button key={league.id} type="button" className="drlcc-destination" onClick={() => openLeague(league)}><span>CLASSIC CUP / {league.memberRole.toUpperCase()}</span><strong>{league.name}</strong><small>{league.visibility.toUpperCase()} LEAGUE</small><b>OPEN LEAGUE DASHBOARD ↗</b></button>)}</div>
    </>;
  } else if (screen === "create-league") {
    content = <><div className="drlcc-page-title"><span>CLASSIC CUP / LEAGUES</span><h1>CREATE LEAGUES</h1><p>Configure a new Classic Cup league.</p></div><form className="drlcc-form" onSubmit={(event) => { event.preventDefault(); navigate("setup-league"); }}>
      <label>LEAGUE NAME<input value={leagueName} onChange={(event) => setLeagueName(event.target.value)} placeholder="Enter league name" required maxLength={60} /></label>
      <label>LEAGUE PRIVACY<select value={privacy} onChange={event => setPrivacy(event.target.value === "public" ? "public" : "private")}><option value="private">Private</option><option value="public">Public</option></select></label>
      <p className="drlcc-inline-note">League creation requires the authenticated Classic Cup league service. This form is a UI workflow preview and does not save data.</p>
      <button type="submit" className="drlcc-primary-button" disabled={!leagueName.trim()}>CONTINUE TO LEAGUE SETUP</button>
    </form>{notice && <p className="drlcc-feedback" role="status">{notice}</p>}</>;
  } else if (screen === "join-leagues") {
    content = <><div className="drlcc-page-title"><span>CLASSIC CUP / LEAGUES</span><h1>JOIN LEAGUES</h1><p>Find a public league or enter an invitation code for a private league.</p></div><form className="drlcc-form" onSubmit={(event) => { event.preventDefault(); if (joinCode.trim()) setNotice("Invitation joining is not connected. No membership has been created."); else navigate("public-leagues"); }}>
      <label>LEAGUE SEARCH<input value={leagueSearch} onChange={(event) => setLeagueSearch(event.target.value)} placeholder="Search public leagues" /></label>
      <label>INVITATION CODE<input value={joinCode} onChange={(event) => setJoinCode(event.target.value)} placeholder="Enter private league code" maxLength={32} /></label>
      <p className="drlcc-inline-note">League discovery and membership changes require the authenticated Classic Cup league service. No league data is fabricated.</p>
      <button type="submit" className="drlcc-primary-button" disabled={!joinCode.trim() && !leagueSearch.trim()}>CONTINUE</button>
    </form>{notice && <p className="drlcc-feedback" role="status">{notice}</p>}</>;
  } else if (screen === "setup-league") {
    content = <section className="drlcc-panel"><h1>CLASSIC LEAGUE SETUP</h1><p>Name: {leagueName} · Visibility: {privacy}</p><div className="drlcc-empty"><strong>SETUP PREVIEW ONLY</strong><p>Commissioner configuration, invitations and creation require the authenticated Classic service. No league has been saved.</p></div></section>;
  } else if (screen === "public-leagues") {
    content = <section className="drlcc-panel"><h1>PUBLIC CLASSIC LEAGUES</h1><p>Search: {leagueSearch || "All public leagues"}</p><div className="drlcc-empty"><strong>DISCOVERY SERVICE NOT CONNECTED</strong><p>No public league list or membership has been fabricated.</p></div></section>;
  } else if (!selectedLeague) {
    content = <section className="drlcc-panel"><h1>SELECT A CLASSIC LEAGUE</h1><button type="button" onClick={() => navigate("active-leagues")}>Return to active leagues</button></section>;
  } else {
    content = <><div className="drlcc-page-title"><span>CLASSIC CUP / SELECTED LEAGUE</span><h1>{selectedLeague?.name ?? "LEAGUE DASHBOARD"}</h1><p>Private league facilities and publications for your selected Classic Cup membership.</p></div>
      <nav className="drlcc-league-tabs" aria-label="League navigation">{leagueTabs.map((tab) => <button type="button" key={tab.id} className={leagueTab === tab.id ? "is-active" : ""} onClick={() => setLeagueTab(tab.id)}>{tab.label}</button>)}</nav>
      {leagueTab === "news" && <LeagueNewsPanel leagueId={selectedLeague?.id ?? null} leagueName={selectedLeague?.name ?? "LEAGUE NAME"} />}
      {leagueTab === "chatroom" && <section className="drlcc-panel"><div className="drlcc-panel-heading"><span>LEAGUE COMMUNICATION</span><h2>CHATROOM / COACHES BOX</h2></div><div className="drlcc-empty"><strong>CHAT SERVICE NOT CONNECTED</strong><p>League members' conversations and announcements will appear here when the secured Coaches Box service is connected.</p></div></section>}
      {leagueTab === "roster" && <><div className="drlcc-two-column"><RosterPanel onPlayerSelect={() => setNotice("Player details require the connected roster feed.")} /><PlayerProfilePanel /></div><LockoutNotice context="League roster actions" /></>}
      {leagueTab === "fixture" && <section className="drlcc-panel drlcc-round-swipe" {...fixtureSwipeProps}><div className="drlcc-panel-heading"><span>SELECTED LEAGUE</span><h2>FIXTURE</h2></div><div className="drlcc-round-stepper"><button type="button" onClick={() => setFixtureRound((round) => Math.max(1, round - 1))} disabled={fixtureRound === 1}>← PREVIOUS ROUND</button><strong>ROUND {fixtureRound}</strong><button type="button" onClick={() => setFixtureRound((round) => Math.min(30, round + 1))} disabled={fixtureRound === 30}>NEXT ROUND →</button></div><div className="drlcc-empty"><strong>FIXTURE SERVICE NOT CONNECTED</strong><p>League matchups and round schedules will appear here when the fixture service is connected.</p></div></section>}
      {leagueTab === "ladder" && <><nav className="drlcc-league-tabs" aria-label="Standings navigation">{LEAGUE_STANDINGS.map(item => <button type="button" key={item.id} aria-pressed={standing === item.id} className={standing === item.id ? "is-active" : ""} onClick={() => setStanding(item.id)}>{item.label}</button>)}</nav>{standing === "league" ? <LeagueLadderPanel/> : <section className="drlcc-panel"><h2>{standing === "player" ? "Player Award Standings" : "Coach Award Standings"}</h2><div className="drlcc-empty">Verified league award standings are not connected.</div></section>}</>}
      {leagueTab === "settings" && <section className="drlcc-panel"><h2>League Settings</h2><p>{selectedLeague.memberRole === "commissioner" ? "Commissioner settings require server-authorised actions." : "Member preferences require the authorised league service."} No settings are saved.</p></section>}
      {leagueTab === "marketplace" && <MarketplacePanel />}
      {notice && <p className="drlcc-feedback" role="status">{notice}</p>}
    </>;
  }

  return <div className="drlcc-app">
    {header}
    <main className="drlcc-main">
      <div className="drlcc-content">{content}</div>
      <footer className="drlcc-footer"><span>DIGITAL RUGBY LEAGUE</span><span>CLASSIC CUP</span><button type="button" onClick={onExit}>RETURN TO DRL DASHBOARD</button></footer>
    </main>
  </div>;
}
