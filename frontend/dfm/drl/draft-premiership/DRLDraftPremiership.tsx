import React, { useEffect, useState } from "react";
import { DRAFT_LEAGUE_TABS, DRAFT_MARKETS, LEAGUE_STANDINGS, type DraftLeagueTab, type DraftMarket, type LeagueStanding } from "../../../src/dfm/navigation/sitemap";
import "./DRLDraftPremiership.css";
import DMLDraftPremiershipArchive from "./DMLDraftPremiershipArchive";
import { DraftNewsroomPanel } from "./core/newsroom";
import { listDrlLeagues, type DrlLeagueSummary } from "../../../src/utils/drlNewsroomClient";

type Screen = "dashboard" | "active-leagues" | "create-league" | "join-league" | "league" | "archive" | "archive-detail" | "leagues" | "setup-league" | "public-leagues";
type Props = { onExit: () => void };

export default function DRLDraftPremiership({ onExit }: Props) {
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [leagueTab, setLeagueTab] = useState<DraftLeagueTab>("news");
  const [standing, setStanding] = useState<LeagueStanding>("league");
  const [market, setMarket] = useState<DraftMarket>("f2f");
  const [leagueName, setLeagueName] = useState("");
  const [privacy, setPrivacy] = useState<"private" | "public">("private");
  const [leagueSearch, setLeagueSearch] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [notice, setNotice] = useState("");
  const [activeLeagues, setActiveLeagues] = useState<DrlLeagueSummary[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<DrlLeagueSummary | null>(null);
  const [loadingLeagues, setLoadingLeagues] = useState(false);
  const [leagueLoadError, setLeagueLoadError] = useState("");

  const navigate = (next: Screen) => {
    setNotice("");
    setScreen(next);
  };
  const back = () => {
    if (screen === "dashboard") {
      onExit();
      return;
    }
    if (screen === "league") { setSelectedLeague(null); navigate("active-leagues"); return; }
    navigate(screen === "archive-detail" ? "archive" : screen === "setup-league" ? "create-league" : screen === "public-leagues" ? "join-league" : ["active-leagues","create-league","join-league"].includes(screen) ? "leagues" : "dashboard");
  };

  const title =
    screen === "dashboard" ? "DRAFT PREMIERSHIP" :
    screen === "leagues" ? "LEAGUES" :
    screen === "setup-league" ? "LEAGUE SETUP" :
    screen === "public-leagues" ? "PUBLIC LEAGUES" :
    screen === "active-leagues" ? "ACTIVE LEAGUES" :
    screen === "create-league" ? "CREATE A LEAGUE" :
    screen === "join-league" ? "JOIN A LEAGUE" :
    screen === "archive" ? "2026 SEASON ARCHIVE" :
    screen === "archive-detail" ? "DML DRAFT PREMIERSHIP 2026" :
    selectedLeague?.name ?? "DRAFT LEAGUE WORKSPACE";

  useEffect(() => {
    if (screen !== "active-leagues") return;
    let cancelled = false;
    setActiveLeagues([]);
    setSelectedLeague(null);
    setLoadingLeagues(true);
    setLeagueLoadError("");
    listDrlLeagues("draft").then((leagues) => {
      if (!cancelled) setActiveLeagues(leagues);
    }).catch((error: unknown) => {
      if (!cancelled) setLeagueLoadError(error instanceof Error ? error.message : "Unable to load Draft leagues.");
    }).finally(() => {
      if (!cancelled) setLoadingLeagues(false);
    });
    return () => { cancelled = true; };
  }, [screen]);

  let content: React.ReactNode;

  if (screen === "dashboard") {
    content = <>
      <section className="drldp-hero">
        <div>
          <span className="drldp-kicker">DIGITAL RUGBY LEAGUE / DRAFT MODE</span>
          <h1>DRAFT <em>PREMIERSHIP.</em></h1>
          <p>The 2026 DML Draft Premiership season archive is connected, with verified franchise rosters, fixtures, results, final standings and transaction history.</p>
          <span className="drldp-preview-tag">2026 SEASON ARCHIVE CONNECTED · READ ONLY</span>
        </div>
        <div className="drldp-hero-mark" aria-hidden="true">DP</div>
      </section>
      <div className="drldp-destination-grid">
        <button className="drldp-destination drldp-featured" onClick={() => navigate("archive")}>
          <span>01 / COMPLETED COMPETITION</span><strong>2026 SEASON ARCHIVE</strong>
          <small>Open the complete DML Draft Premiership historical season record</small><b>OPEN SEASON ARCHIVE ↗</b>
        </button>
        <button className="drldp-destination" onClick={() => navigate("leagues")}>
          <span>02 / YOUR COMPETITIONS</span><strong>LEAGUES</strong>
          <small>Active leagues, creation and joining</small><b>OPEN LEAGUES ↗</b>
        </button>
        <button className="drldp-destination" onClick={() => navigate("join-league")}>
          <span>03 / FIND A COMPETITION</span><strong>JOIN A LEAGUE</strong>
          <small>Public league discovery and invitation-code joining</small><b>JOINING SERVICE PENDING ↗</b>
        </button>
        <button className="drldp-destination" onClick={() => navigate("create-league")}>
          <span>04 / COMMISSIONER</span><strong>CREATE A LEAGUE</strong>
          <small>Commissioner setup and new competition configuration</small><b>CREATION SERVICE PENDING ↗</b>
        </button>
      </div>
      <div className="drldp-notice">
        <strong>CONNECTED DATA / LIVE SERVICES STATUS</strong>
        <p>The 2026 historical archive is available now. Live authentication, league creation and joining, roster changes, trade proposals, chat and real-time scoring still require their secured application services; those controls are not represented as operational.</p>
      </div>
    </>;
  } else if (screen === "leagues") {
    content = <section className="drldp-panel"><h1>Draft Leagues</h1><div className="drldp-destination-grid">
      {([{id:"active-leagues",label:"Active Leagues"},{id:"create-league",label:"Create League"},{id:"join-league",label:"Join League"}] as const).map(item => <button type="button" key={item.id} className="drldp-destination" onClick={() => navigate(item.id)}><strong>{item.label}</strong><small>Draft Premiership only</small></button>)}
    </div></section>;
  } else if (screen === "active-leagues") {
    content = <section className="drldp-panel">
      <div className="drldp-panel-heading"><span>DRAFT PREMIERSHIP / AUTHENTICATED MEMBERSHIPS</span><h2>ACTIVE LEAGUES</h2></div>
      {loadingLeagues && <div className="drldp-module-state"><b>LOADING DRAFT LEAGUES</b><p>Checking your authenticated league memberships.</p></div>}
      {leagueLoadError && <div className="drldp-module-state" role="alert"><b>LEAGUES COULD NOT BE LOADED</b><p>{leagueLoadError}</p></div>}
      {!loadingLeagues && !leagueLoadError && activeLeagues.length === 0 && <div className="drldp-module-state"><b>NO ACTIVE DRAFT LEAGUES</b><p>No active Draft Premiership league memberships were found for this account.</p></div>}
      <div className="drldp-destination-grid">{activeLeagues.map((league) => <button key={league.id} className="drldp-destination" onClick={() => { setSelectedLeague(league); setLeagueTab("news"); setStanding("league"); setMarket("f2f"); navigate("league"); }}>
        <span>DRAFT PREMIERSHIP / {league.memberRole.toUpperCase()}</span><strong>{league.name}</strong>
        <small>{league.visibility.toUpperCase()} LEAGUE</small><b>OPEN LEAGUE DASHBOARD ↗</b>
      </button>)}</div>
    </section>;
  } else if (screen === "archive") {
    content = <section className="drldp-panel">
      <div className="drldp-panel-heading"><span>COMPLETED COMPETITION / HISTORICAL 2026</span><h2>DML DRAFT PREMIERSHIP</h2></div>
      <div className="drldp-archive-card">
        <div>
          <span className="drldp-kicker">SEASON 2026 / TOP 8 FINALS</span>
          <h3>DML DRAFT PREMIERSHIP <em>2026.</em></h3>
          <p>14 franchises · 23 regular-season rounds · four finals rounds · 170 recorded matches.</p>
        </div>
        <div className="drldp-archive-champion">
          <span>2026 GRAND FINAL CHAMPION</span>
          <strong>Parramatta Sixties</strong>
          <b>665 — 622</b>
          <small>Defeated Biripi Dolphins · Round 27</small>
        </div>
      </div>
      <div className="drldp-archive-stat-row">
        <div><strong>14</strong><span>FRANCHISES</span></div>
        <div><strong>27</strong><span>ROUNDS</span></div>
        <div><strong>170</strong><span>MATCHES</span></div>
        <div><strong>568</strong><span>TRANSACTIONS</span></div>
      </div>
      <button className="drldp-primary" onClick={() => navigate("archive-detail")}>OPEN 2026 SEASON ARCHIVE ↗</button>
      <p className="drldp-inline-note">Historical, read-only competition data. No coach account details or private membership records are published.</p>
    </section>;
  } else if (screen === "create-league") {
    content = <section className="drldp-panel">
      <div className="drldp-panel-heading"><span>COMMISSIONER / LEAGUE SETUP</span><h2>CREATE A LEAGUE</h2></div>
      <form className="drldp-form" onSubmit={(event) => { event.preventDefault(); navigate("setup-league"); }}>
        <label>LEAGUE NAME<input value={leagueName} onChange={(event) => setLeagueName(event.target.value)} placeholder="Enter a league name" maxLength={60} required /></label>
        <label>LEAGUE VISIBILITY<select value={privacy} onChange={(event) => setPrivacy(event.target.value as "private" | "public")}><option value="private">Private league</option><option value="public">Public league</option></select></label>
        <p className="drldp-inline-note">Preview only. Secured league creation, commissioner permissions, invitations and persistence are not connected yet.</p>
        <button className="drldp-primary" type="submit" disabled={!leagueName.trim()}>CONTINUE TO LEAGUE SETUP</button>
      </form>
      {notice && <p className="drldp-feedback" role="status">{notice}</p>}
    </section>;
  } else if (screen === "join-league") {
    content = <section className="drldp-panel">
      <div className="drldp-panel-heading"><span>FIND A COMPETITION</span><h2>JOIN A LEAGUE</h2></div>
      <form className="drldp-form" onSubmit={(event) => { event.preventDefault(); if (inviteCode.trim()) setNotice("Invitation joining is not connected. No membership has been created."); else navigate("public-leagues"); }}>
        <label>PUBLIC LEAGUE SEARCH<input value={leagueSearch} onChange={(event) => setLeagueSearch(event.target.value)} placeholder="Search public Draft leagues" /></label>
        <label>PRIVATE INVITATION CODE<input value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} placeholder="Enter invitation code" maxLength={32} /></label>
        <p className="drldp-inline-note">Discovery and membership changes require the secured Draft league service.</p>
        <button className="drldp-primary" type="submit" disabled={!leagueSearch.trim() && !inviteCode.trim()}>SEARCH / CONTINUE</button>
      </form>
      {notice && <p className="drldp-feedback" role="status">{notice}</p>}
    </section>;
  } else if (screen === "archive-detail") {
    content = <DMLDraftPremiershipArchive onExit={() => navigate("archive")} />;
  } else if (screen === "setup-league") {
    content = <section className="drldp-panel"><h1>Draft League Setup</h1><p>Name: {leagueName} · Visibility: {privacy}</p><div className="drldp-module-state">Preview only. No league has been created or saved.</div></section>;
  } else if (screen === "public-leagues") {
    content = <section className="drldp-panel"><h1>Public Draft Leagues</h1><p>Search: {leagueSearch || "All public leagues"}</p><div className="drldp-module-state">Public Draft discovery is not connected. No leagues or memberships are fabricated.</div></section>;
  } else if (!selectedLeague) {
    content = <section className="drldp-panel"><h1>Select a Draft league</h1><button type="button" className="drldp-primary" onClick={() => navigate("active-leagues")}>Return to active leagues</button></section>;
  } else {
    const label = DRAFT_LEAGUE_TABS.find(item => item.id === leagueTab)?.label;
    content = <section className="drldp-panel">
      <div className="drldp-panel-heading"><span>DRAFT PREMIERSHIP / SELECTED LEAGUE</span><h2>{selectedLeague.name}</h2></div>
      <nav className="drldp-sitemap-tabs" aria-label="Draft league navigation">{DRAFT_LEAGUE_TABS.map(item => <button type="button" key={item.id} aria-pressed={leagueTab === item.id} onClick={() => setLeagueTab(item.id)}>{item.label}</button>)}</nav>
      {leagueTab === "news" ? <DraftNewsroomPanel leagueId={selectedLeague.id} leagueName={selectedLeague.name}/> : <>
        <h2>{label}</h2>
        {leagueTab === "ladder" && <nav className="drldp-sitemap-tabs" aria-label="Draft standings navigation">{LEAGUE_STANDINGS.map(item => <button type="button" key={item.id} aria-pressed={standing === item.id} onClick={() => setStanding(item.id)}>{item.label}</button>)}</nav>}
        {leagueTab === "marketplace" && <nav className="drldp-sitemap-tabs" aria-label="Draft marketplace navigation">{DRAFT_MARKETS.map(item => <button type="button" key={item.id} aria-pressed={market === item.id} onClick={() => setMarket(item.id)}>{item.label}</button>)}</nav>}
        <div className="drldp-module-state"><b>{leagueTab === "ladder" ? LEAGUE_STANDINGS.find(item => item.id === standing)?.label : leagueTab === "marketplace" ? DRAFT_MARKETS.find(item => item.id === market)?.label : label} — SERVICE NOT CONNECTED</b><p>{leagueTab === "settings" && selectedLeague.memberRole === "commissioner" ? "Commissioner actions require server authorisation. " : ""}Live Draft records and actions require the authorised selected-league service. No Classic Cup records or sample transactions are displayed.</p></div>
      </>}
    </section>;
  }

  return <main className="drldp-app">
    <header className="drldp-header">
      <button className="drldp-back" onClick={back}><span aria-hidden="true">←</span>{screen === "dashboard" ? "DRL HQ" : screen === "league" ? "ACTIVE LEAGUES" : "DRAFT PREMIERSHIP"}</button>
      <div className="drldp-brand"><span>DRL</span><strong>DRAFT PREMIERSHIP</strong></div>
      <span className="drldp-header-status">{screen === "league" ? "SELECTED DRAFT LEAGUE" : screen === "archive" || screen === "archive-detail" ? "2026 ARCHIVE / READ ONLY" : "SEASON ARCHIVE / FOUNDATION"}</span>
    </header>
    <div className="drldp-main"><div className="drldp-content">
      <div className="drldp-breadcrumb">DIGITAL RUGBY LEAGUE <span>/</span> {title}</div>
      {content}
      {screen !== "archive-detail" && <footer className="drldp-footer"><span>DIGITAL RUGBY LEAGUE</span><span>DRAFT PREMIERSHIP</span><button onClick={onExit}>RETURN TO DRL HQ</button></footer>}
    </div></div>
  </main>;
}
