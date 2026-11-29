import React, { useState } from "react";
import "./DRLDraftPremiership.css";
import { DraftEnginePanel, DraftOrderPanel, DraftSquadPanel, DraftTradePanel, DraftWaiverPanel, DraftPointsPanel, DraftLadderPanel, DraftAwardsPanel, DraftOddsPanel, DraftNewsroomPanel, DraftLockoutPanel, DRAFT_ROUNDS } from "./core";

type Screen = "dashboard" | "active-leagues" | "create-league" | "join-league" | "league";
type LeagueTab = "news" | "chatroom" | "roster" | "marketplace" | "fixture" | "standings";
type MarketTab = "f2f" | "rfa" | "fa";
const leagueTabs: { id: LeagueTab; label: string }[] = [
  { id: "news", label: "News" }, { id: "chatroom", label: "Chatroom" }, { id: "roster", label: "Roster" },
  { id: "marketplace", label: "Marketplace" }, { id: "fixture", label: "Fixture" }, { id: "standings", label: "Standings" }
];
const marketTabs: { id: MarketTab; label: string; description: string }[] = [
  { id: "f2f", label: "F2F", description: "Franchise-to-Franchise" },
  { id: "rfa", label: "RFA", description: "Restricted Free Agent" }, { id: "fa", label: "FA", description: "Free Agent" }
];
type Props = { onExit: () => void };
export default function DRLDraftPremiership({ onExit }: Props) {
  const [screen,setScreen]=useState<Screen>("dashboard");
  const [leagueTab,setLeagueTab]=useState<LeagueTab>("news");
  const [marketTab,setMarketTab]=useState<MarketTab>("f2f");
  const [leagueName,setLeagueName]=useState("");
  const [privacy,setPrivacy]=useState<"private"|"public">("private");
  const [leagueSearch,setLeagueSearch]=useState("");
  const [inviteCode,setInviteCode]=useState("");
  const [notice,setNotice]=useState("");
  const [round,setRound]=useState(1);
  const navigate=(next:Screen)=>{setNotice("");setScreen(next);if(next==="league"){setLeagueTab("news");setMarketTab("f2f");setRound(1);}};
  const back=()=>{if(screen==="dashboard"){onExit();return;}navigate(screen==="league"?"active-leagues":"dashboard");};
  const title=screen==="dashboard"?"DRAFT PREMIERSHIP":screen==="active-leagues"?"ACTIVE LEAGUES":screen==="create-league"?"CREATE A LEAGUE":screen==="join-league"?"JOIN A LEAGUE":"LEAGUE WORKSPACE";
  const roundStage=round<=23?"REGULAR SEASON":"FINALS";
  let content:React.ReactNode;
  if(screen==="dashboard") content=<>
    <section className="drldp-hero"><div><span className="drldp-kicker">DIGITAL RUGBY LEAGUE / DRAFT MODE</span><h1>DRAFT <em>PREMIERSHIP.</em></h1><p>Every Draft league has its own franchise rosters, player market, fixture, standings and communications.</p><span className="drldp-preview-tag">NAVIGATION PREVIEW · NO ACCOUNT REQUIRED</span></div><div className="drldp-hero-mark" aria-hidden="true">DP</div></section>
    <div className="drldp-destination-grid">
      <button className="drldp-destination drldp-featured" onClick={()=>navigate("active-leagues")}><span>01 / YOUR COMPETITIONS</span><strong>ACTIVE LEAGUES</strong><small>Open your Draft league workspaces</small><b>VIEW ACTIVE LEAGUES ↗</b></button>
      <button className="drldp-destination" onClick={()=>navigate("join-league")}><span>02 / FIND A COMPETITION</span><strong>JOIN A LEAGUE</strong><small>Find a public league or enter an invitation code</small><b>FIND A LEAGUE ↗</b></button>
      <button className="drldp-destination" onClick={()=>navigate("create-league")}><span>03 / COMMISSIONER</span><strong>CREATE A LEAGUE</strong><small>Preview the league setup pathway</small><b>CREATE A LEAGUE ↗</b></button>
    </div>
    <div className="drldp-notice"><strong>DRAFT COMPETITION STRUCTURE</strong><p>League-based competition: 23 regular-season rounds followed by four finals rounds (Rounds 24–27). There is no standalone Draft overall rankings competition.</p></div>
  </>;
  else if(screen==="active-leagues") content=<section className="drldp-panel"><div className="drldp-panel-heading"><span>YOUR COMPETITIONS</span><h2>ACTIVE LEAGUES</h2></div><div className="drldp-empty"><strong>LEAGUE MEMBERSHIP SERVICE NOT CONNECTED</strong><p>Your active Draft leagues will appear here when the secured league service is implemented. No sample memberships are fabricated.</p><button className="drldp-primary" onClick={()=>navigate("league")}>PREVIEW INDIVIDUAL LEAGUE WORKSPACE</button><small>Preview only — no membership is created.</small></div></section>;
  else if(screen==="create-league") content=<section className="drldp-panel"><div className="drldp-panel-heading"><span>COMMISSIONER / LEAGUE SETUP</span><h2>CREATE A LEAGUE</h2></div><form className="drldp-form" onSubmit={e=>{e.preventDefault();setNotice("League creation is not connected. No league has been created or saved.");}}><label>LEAGUE NAME<input value={leagueName} onChange={e=>setLeagueName(e.target.value)} placeholder="Enter a league name" maxLength={60} required/></label><label>LEAGUE VISIBILITY<select value={privacy} onChange={e=>setPrivacy(e.target.value as "private"|"public")}><option value="private">Private league</option><option value="public">Public league</option></select></label><p className="drldp-inline-note">Preview only. League setup, invitations and persistence are deferred until the secured services phase.</p><button className="drldp-primary" type="submit" disabled={!leagueName.trim()}>CONTINUE TO LEAGUE SETUP</button></form>{notice&&<p className="drldp-feedback" role="status">{notice}</p>}</section>;
  else if(screen==="join-league") content=<section className="drldp-panel"><div className="drldp-panel-heading"><span>FIND A COMPETITION</span><h2>JOIN A LEAGUE</h2></div><form className="drldp-form" onSubmit={e=>{e.preventDefault();setNotice("League discovery and joining are not connected. No membership has been created.");}}><label>PUBLIC LEAGUE SEARCH<input value={leagueSearch} onChange={e=>setLeagueSearch(e.target.value)} placeholder="Search public Draft leagues"/></label><label>PRIVATE INVITATION CODE<input value={inviteCode} onChange={e=>setInviteCode(e.target.value)} placeholder="Enter invitation code" maxLength={32}/></label><p className="drldp-inline-note">Discovery and membership changes require the secured Draft league service.</p><button className="drldp-primary" type="submit" disabled={!leagueSearch.trim()&&!inviteCode.trim()}>SEARCH / CONTINUE</button></form>{notice&&<p className="drldp-feedback" role="status">{notice}</p>}</section>;
  else content=<>
    <section className="drldp-league-banner"><div><span className="drldp-kicker">DRAFT LEAGUE / WORKSPACE PREVIEW</span><h2>YOUR <em>LEAGUE.</em></h2><p>League-specific competition tools and communications are grouped together. This is not a live league.</p></div><span className="drldp-preview-tag">PREVIEW ONLY</span></section>
    <nav className="drldp-tabs" aria-label="Draft league navigation">{leagueTabs.map(tab=><button key={tab.id} className={leagueTab===tab.id?"active":""} onClick={()=>setLeagueTab(tab.id)} aria-pressed={leagueTab===tab.id}>{tab.label}</button>)}</nav>
    {leagueTab==="news"&&<DraftNewsroomPanel/>}
    {leagueTab==="chatroom"&&<section className="drldp-module"><header><span>LEAGUE COMMUNICATION</span><h3>CHATROOM / COACHES BOX</h3></header><div className="drldp-module-state"><b>CHAT SERVICE NOT CONNECTED</b><p>Permanent league group chat and authorised private manager messages require server-side membership checks and access controls. No messaging or private data is exposed in this preview.</p></div></section>}
    {leagueTab==="roster"&&<><DraftSquadPanel/><div className="drldp-engine-pair"><DraftEnginePanel/><DraftOrderPanel/></div></>}
    {leagueTab==="marketplace"&&<><div className="drldp-market-tabs">{marketTabs.map(tab=><button key={tab.id} className={marketTab===tab.id?"active":""} onClick={()=>setMarketTab(tab.id)} aria-pressed={marketTab===tab.id}><strong>{tab.label}</strong><small>{tab.description}</small></button>)}</div>{marketTab==="f2f"?<DraftTradePanel/>:<DraftWaiverPanel key={marketTab} initialMarket={marketTab}/>}</>}
    {leagueTab==="fixture"&&<><section className="drldp-module"><header><span>SELECTED DRAFT LEAGUE</span><h3>ROUND {round} · {roundStage}</h3></header><div className="drldp-round-strip" aria-label="Select fixture round">{DRAFT_ROUNDS.map(item=><button key={item.round} className={round===item.round?"active":""} onClick={()=>setRound(item.round)} aria-pressed={round===item.round} aria-label={`Round ${item.round}, ${item.stage==="finals"?"finals":"regular season"}`}>{item.round}</button>)}</div><p className="drldp-round-caption">Rounds 1–23: Regular season · Rounds 24–27: Finals</p><div className="drldp-module-state"><b>FIXTURE SERVICE NOT CONNECTED</b><p>Verified league matchups, results, live status and future fixture projections will appear here when fixture data is connected.</p></div></section><div className="drldp-engine-pair"><DraftPointsPanel/><DraftLockoutPanel/></div></>}
    {leagueTab==="standings"&&<><DraftLadderPanel/><div className="drldp-engine-pair"><DraftAwardsPanel/><DraftOddsPanel/></div></>}
  </>;
  return <main className="drldp-app"><header className="drldp-header"><button className="drldp-back" onClick={back}><span aria-hidden="true">←</span>{screen==="dashboard"?"DRL HQ":screen==="league"?"ACTIVE LEAGUES":"DRAFT PREMIERSHIP"}</button><div className="drldp-brand"><span>DRL</span><strong>DRAFT PREMIERSHIP</strong></div><span className="drldp-header-status">FOUNDATION PREVIEW</span></header><div className="drldp-main"><div className="drldp-content"><div className="drldp-breadcrumb">DIGITAL RUGBY LEAGUE <span>/</span> {title}</div>{content}<footer className="drldp-footer"><span>DIGITAL RUGBY LEAGUE</span><span>DRAFT PREMIERSHIP</span><button onClick={onExit}>RETURN TO DRL HQ</button></footer></div></div></main>;
}
