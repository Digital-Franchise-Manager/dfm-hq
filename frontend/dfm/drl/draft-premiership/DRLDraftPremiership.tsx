import { useState } from "react";
import "./DRLDraftPremiership.css";

type Screen = "dashboard" | "active-leagues" | "create-league" | "join-league" | "league";
type LeagueTab = "news" | "chatroom" | "roster" | "marketplace" | "fixture" | "standings";
type MarketTab = "f2f" | "rfa" | "fa";

const leagueTabs: { id: LeagueTab; label: string }[] = [
  { id: "news", label: "News" },
  { id: "chatroom", label: "Chatroom" },
  { id: "roster", label: "Roster" },
  { id: "marketplace", label: "Marketplace" },
  { id: "fixture", label: "Fixture" },
  { id: "standings", label: "Standings" }
];

const marketTabs: { id: MarketTab; label: string; description: string }[] = [
  { id: "f2f", label: "F2F", description: "Franchise-to-Franchise transfers" },
  { id: "rfa", label: "RFA", description: "Restricted Free Agents" },
  { id: "fa", label: "FA", description: "Free Agents" }
];

type Props = { onExit: () => void };

export default function DRLDraftPremiership({ onExit }: Props) {
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [leagueTab, setLeagueTab] = useState<LeagueTab>("news");
  const [marketTab, setMarketTab] = useState<MarketTab>("f2f");
  const [leagueName, setLeagueName] = useState("");
  const [privacy, setPrivacy] = useState<"private" | "public">("private");
  const [leagueSearch, setLeagueSearch] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [notice, setNotice] = useState("");
  const [round, setRound] = useState(1);

  const navigate = (next: Screen) => {
    setNotice("");
    setScreen(next);
    if (next === "league") {
      setLeagueTab("news");
      setMarketTab("f2f");
      setRound(1);
    }
  };

  const openPreview = () => navigate("league");
  const back = () => {
    if (screen === "dashboard") {
      onExit();
      return;
    }
    if (screen === "league") {
      navigate("active-leagues");
      return;
    }
    navigate("dashboard");
  };

  const title = screen === "dashboard" ? "DRAFT PREMIERSHIP" :
    screen === "active-leagues" ? "ACTIVE LEAGUES" :
    screen === "create-league" ? "CREATE A LEAGUE" :
    screen === "join-league" ? "JOIN A LEAGUE" : "LEAGUE WORKSPACE";

  let content;
  if (screen === "dashboard") {
    content = <>
      <section className="drldp-hero">
        <div>
          <span className="drldp-kicker">DIGITAL RUGBY LEAGUE / DRAFT MODE</span>
          <h1>DRAFT <em>PREMIERSHIP.</em></h1>
          <p>Manage your franchise inside a dedicated Draft league. Every league has its own roster, marketplace, fixture, standings and communications.</p>
          <span className="drldp-preview-tag">NAVIGATION PREVIEW · NO ACCOUNT REQUIRED</span>
        </div>
        <div className="drldp-hero-mark" aria-hidden="true">DP</div>
      </section>
      <div className="drldp-destination-grid">
        <button className="drldp-destination drldp-featured" onClick={() => navigate("active-leagues")}>
          <span>01 / YOUR COMPETITIONS</span><strong>ACTIVE LEAGUES</strong>
          <small>Open your Draft league workspaces</small><b>VIEW ACTIVE LEAGUES ↗</b>
        </button>
        <button className="drldp-destination" onClick={() => navigate("join-league")}>
          <span>02 / FIND A COMPETITION</span><strong>JOIN A LEAGUE</strong>
          <small>Find a public league or use an invitation code</small><b>FIND A LEAGUE ↗</b>
        </button>
        <button className="drldp-destination" onClick={() => navigate("create-league")}>
          <span>03 / COMMISSIONER</span><strong>CREATE A LEAGUE</strong>
          <small>Preview the league setup pathway</small><b>CREATE A LEAGUE ↗</b>
        </button>
      </div>
      <div className="drldp-notice"><strong>DRAFT COMPETITION RULE</strong><p>Draft Premiership participation is league-based. The Draft Premiership does not have a standalone overall rankings competition.</p></div>
    </>;
  } else if (screen === "active-leagues") {
    content = <section className="drldp-panel">
      <div className="drldp-panel-heading"><span>YOUR COMPETITIONS</span><h2>ACTIVE LEAGUES</h2></div>
      <div className="drldp-empty"><strong>LEAGUE MEMBERSHIP SERVICE NOT CONNECTED</strong><p>Your active Draft leagues will be displayed here when the secured league service is implemented. No sample leagues or memberships are fabricated.</p><button className="drldp-primary" onClick={openPreview}>PREVIEW INDIVIDUAL LEAGUE WORKSPACE</button><small>Preview only — no league membership is created.</small></div>
    </section>;
  } else if (screen === "create-league") {
    content = <section className="drldp-panel">
      <div className="drldp-panel-heading"><span>COMMISSIONER / LEAGUE SETUP</span><h2>CREATE A LEAGUE</h2></div>
      <form className="drldp-form" onSubmit={(event) => { event.preventDefault(); setNotice("League creation is not connected. No league has been created or saved."); }}>
        <label>LEAGUE NAME<input value={leagueName} onChange={(event) => setLeagueName(event.target.value)} placeholder="Enter a league name" maxLength={60} required /></label>
        <label>LEAGUE VISIBILITY<select value={privacy} onChange={(event) => setPrivacy(event.target.value as "private" | "public")}><option value="private">Private league</option><option value="public">Public league</option></select></label>
        <p className="drldp-inline-note">This is a navigation and form preview. League configuration, invitations and persistence will be connected in a later phase.</p>
        <button className="drldp-primary" type="submit" disabled={!leagueName.trim()}>CONTINUE TO LEAGUE SETUP</button>
      </form>
      {notice && <p className="drldp-feedback" role="status">{notice}</p>}
    </section>;
  } else if (screen === "join-league") {
    content = <section className="drldp-panel">
      <div className="drldp-panel-heading"><span>FIND A COMPETITION</span><h2>JOIN A LEAGUE</h2></div>
      <form className="drldp-form" onSubmit={(event) => { event.preventDefault(); setNotice("League discovery and joining are not connected. No membership has been created."); }}>
        <label>PUBLIC LEAGUE SEARCH<input value={leagueSearch} onChange={(event) => setLeagueSearch(event.target.value)} placeholder="Search public Draft leagues" /></label>
        <label>PRIVATE INVITATION CODE<input value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} placeholder="Enter invitation code" maxLength={32} /></label>
        <p className="drldp-inline-note">Search results and membership changes require the secured Draft league service. No league data is invented.</p>
        <button className="drldp-primary" type="submit" disabled={!leagueSearch.trim() && !inviteCode.trim()}>SEARCH / CONTINUE</button>
      </form>
      {notice && <p className="drldp-feedback" role="status">{notice}</p>}
    </section>;
  } else {
    content = <>
      <section className="drldp-league-banner"><div><span className="drldp-kicker">DRAFT LEAGUE / WORKSPACE PREVIEW</span><h2>YOUR <em>LEAGUE.</em></h2><p>League-specific tools and communications are grouped together. This preview does not represent a live league or membership.</p></div><span className="drldp-preview-tag">PREVIEW ONLY</span></section>
      <nav className="drldp-tabs" aria-label="Draft league navigation">{leagueTabs.map((tab) => <button key={tab.id} className={leagueTab === tab.id ? "active" : ""} onClick={() => setLeagueTab(tab.id)}>{tab.label}</button>)}</nav>
      {leagueTab === "news" && <section className="drldp-panel"><div className="drldp-panel-heading"><span>LEAGUE PUBLICATIONS</span><h2>LEAGUE NEWS</h2></div><div className="drldp-empty"><strong>LEAGUE NEWSROOM NOT CONNECTED</strong><p>Verified league announcements, editorial stories, fixture releases, trades, deadlines and award notices will appear here. No fictional real-world news is displayed.</p></div></section>}
      {leagueTab === "chatroom" && <section className="drldp-panel"><div className="drldp-panel-heading"><span>LEAGUE COMMUNICATION</span><h2>CHATROOM / COACHES BOX</h2></div><div className="drldp-empty"><strong>CHAT SERVICE NOT CONNECTED</strong><p>The permanent group chat for authorised league participants will be implemented with server-side membership checks and message access controls. This preview has no messaging or private data.</p></div></section>}
      {leagueTab === "roster" && <section className="drldp-panel"><div className="drldp-panel-heading"><span>FRANCHISE MANAGEMENT</span><h2>MY ROSTER</h2></div><div className="drldp-empty"><strong>DRAFT ROSTER SERVICE NOT CONNECTED</strong><p>Your complete franchise roster and player actions will appear here after the Draft roster service is implemented. No player ownership or roster data is fabricated.</p><div className="drldp-action-chips"><span>PLAYER PROFILE</span><span>TRADE</span><span>SWAP</span><span>CAPTAIN</span><span>VICE-CAPTAIN</span></div></div></section>}
      {leagueTab === "marketplace" && <section className="drldp-panel"><div className="drldp-panel-heading"><span>PLAYER ACQUISITION</span><h2>MARKETPLACE</h2></div><div className="drldp-market-tabs">{marketTabs.map((tab) => <button key={tab.id} className={marketTab === tab.id ? "active" : ""} onClick={() => setMarketTab(tab.id)}><strong>{tab.label}</strong><small>{tab.description}</small></button>)}</div><div className="drldp-empty"><strong>{marketTabs.find((tab) => tab.id === marketTab)?.label} MARKET NOT CONNECTED</strong><p>{marketTab === "f2f" ? "Franchise-to-Franchise player trade listings and balanced proposals will be shown here." : marketTab === "rfa" ? "Restricted Free Agent listings and their signing process will be shown here." : "Eligible Free Agent listings and recruitment actions will be shown here."}</p></div></section>}
      {leagueTab === "fixture" && <section className="drldp-panel"><div className="drldp-panel-heading"><span>SELECTED DRAFT LEAGUE</span><h2>FIXTURE</h2></div><div className="drldp-round-heading"><strong>ROUND {round}</strong><span>27-ROUND SEASON</span></div><div className="drldp-round-strip" aria-label="Select fixture round">{Array.from({ length: 27 }, (_, index) => index + 1).map((value) => <button key={value} className={round === value ? "active" : ""} onClick={() => setRound(value)} aria-pressed={round === value}>{value}</button>)}</div><div className="drldp-empty"><strong>FIXTURE SERVICE NOT CONNECTED</strong><p>Round selection is available in this preview. League matchups, results and live match information will appear when verified fixture data is connected.</p></div></section>}
      {leagueTab === "standings" && <section className="drldp-panel"><div className="drldp-panel-heading"><span>LEAGUE PERFORMANCE</span><h2>STANDINGS</h2></div><div className="drldp-empty"><strong>STANDINGS SERVICE NOT CONNECTED</strong><p>Competition standings, player awards and coach awards will be displayed from verified Draft league results when the relevant services are implemented.</p></div></section>}
    </>;
  }

  return <main className="drldp-app">
    <header className="drldp-header"><button className="drldp-back" onClick={back}><span aria-hidden="true">←</span>{screen === "dashboard" ? "DRL HQ" : screen === "league" ? "ACTIVE LEAGUES" : "DRAFT PREMIERSHIP"}</button><div className="drldp-brand"><span>DRL</span><strong>DRAFT PREMIERSHIP</strong></div><span className="drldp-header-status">FOUNDATION PREVIEW</span></header>
    <div className="drldp-main"><div className="drldp-content"><div className="drldp-breadcrumb">DIGITAL RUGBY LEAGUE <span>/</span> {title}</div>{content}<footer className="drldp-footer"><span>DIGITAL RUGBY LEAGUE</span><span>DRAFT PREMIERSHIP</span><button onClick={onExit}>RETURN TO DRL HQ</button></footer></div></div>
  </main>;
}
