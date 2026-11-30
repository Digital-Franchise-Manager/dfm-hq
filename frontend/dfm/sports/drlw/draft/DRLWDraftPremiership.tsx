import { useState } from "react";
import "./DRLWDraftPremiership.css";
type Props = { onExit: () => void };
type Screen = "overview" | "active-leagues" | "create-league" | "join-league" | "roster" | "marketplace" | "fixture" | "standings";
const screens: { id: Screen; label: string; detail: string }[] = [
  { id: "overview", label: "Competition Overview", detail: "DRLW Draft Premiership home" },
  { id: "active-leagues", label: "Active Leagues", detail: "DRLW Draft memberships are not connected" },
  { id: "create-league", label: "Create a League", detail: "DRLW Draft league setup preview" },
  { id: "join-league", label: "Join a League", detail: "DRLW Draft league discovery preview" },
  { id: "roster", label: "Roster", detail: "DRLW Draft roster and player ownership service is not connected" },
  { id: "marketplace", label: "Marketplace", detail: "DRLW Draft recruitment and trade services are not connected" },
  { id: "fixture", label: "Fixture", detail: "DRLW Draft fixture schedule is not connected" },
  { id: "standings", label: "Standings", detail: "DRLW Draft standings and awards are not connected" }
];
export default function DRLWDraftPremiership({ onExit }: Props) {
  const [screen, setScreen] = useState<Screen>("overview");
  const active = screens.find((item) => item.id === screen) ?? {
    id: "overview" as Screen,
    label: "Competition Overview",
    detail: "DRLW Draft Premiership home"
  };
  return <main className="drlw-app"><header className="drlw-header"><button onClick={onExit}>← DFM HQ</button><div><span>DRLW</span><strong>DRAFT PREMIERSHIP</strong></div><small>INDEPENDENT SPORT ENVIRONMENT</small></header><section className="drlw-hero"><p>DIGITAL RUGBY LEAGUE WOMEN'S</p><h1>DRAFT <em>PREMIERSHIP.</em></h1><span>Dedicated women's draft competition foundation. Separate from DRL.</span></section><nav className="drlw-nav" aria-label="DRLW Draft Premiership navigation">{screens.map((item) => <button key={item.id} className={screen === item.id ? "active" : ""} onClick={() => setScreen(item.id)}>{item.label}</button>)}</nav><section className="drlw-panel"><span className="drlw-kicker">DRLW DRAFT / {active.label.toUpperCase()}</span><h2>{active.label}</h2><p>{active.detail}</p><div className="drlw-notice"><strong>FOUNDATION PREVIEW</strong><span>No DRL draft rules, player records, league memberships or competition data are reused. DRLW-specific rules must be established before engines are implemented.</span></div></section><footer className="drlw-footer">DIGITAL RUGBY LEAGUE WOMEN'S · DRAFT PREMIERSHIP</footer></main>;
}
