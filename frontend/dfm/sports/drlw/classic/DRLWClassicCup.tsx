import { useState } from "react";
import "./DRLWClassicCup.css";

type Props = { onExit: () => void };
type Screen = "overview" | "roster" | "rankings" | "leagues" | "marketplace" | "fixture" | "awards";
const screens: { id: Screen; label: string; detail: string }[] = [
  { id: "overview", label: "Competition Overview", detail: "DRLW Classic Cup home" },
  { id: "roster", label: "Roster", detail: "DRLW-specific squad rules and player feed are not yet connected" },
  { id: "rankings", label: "Overall Rankings", detail: "Overall competition rankings will use DRLW-only records" },
  { id: "leagues", label: "Leagues", detail: "Create, join and manage DRLW Classic leagues" },
  { id: "marketplace", label: "Marketplace", detail: "DRLW player market is not connected" },
  { id: "fixture", label: "Fixture", detail: "DRLW fixture schedule is not connected" },
  { id: "awards", label: "Awards", detail: "DRLW awards rules and results are not yet defined" }
];
export default function DRLWClassicCup({ onExit }: Props) {
  const [screen, setScreen] = useState<Screen>("overview");
  const active = screens.find((item) => item.id === screen) ?? {
    id: "overview" as Screen,
    label: "Competition Overview",
    detail: "DRLW Classic Cup home"
  };
  return <main className="drlw-app"><header className="drlw-header"><button onClick={onExit}>← DFM HQ</button><div><span>DRLW</span><strong>CLASSIC CUP</strong></div><small>INDEPENDENT SPORT ENVIRONMENT</small></header><section className="drlw-hero"><p>DIGITAL RUGBY LEAGUE WOMEN'S</p><h1>CLASSIC <em>CUP.</em></h1><span>Dedicated women's competition foundation. Separate from DRL.</span></section><nav className="drlw-nav" aria-label="DRLW Classic Cup navigation">{screens.map((item) => <button key={item.id} className={screen === item.id ? "active" : ""} onClick={() => setScreen(item.id)}>{item.label}</button>)}</nav><section className="drlw-panel"><span className="drlw-kicker">DRLW CLASSIC / {active.label.toUpperCase()}</span><h2>{active.label}</h2><p>{active.detail}</p><div className="drlw-notice"><strong>FOUNDATION PREVIEW</strong><span>No DRL rules, player records, results or competition data are reused. DRLW-specific rules must be established before engines are implemented.</span></div></section><footer className="drlw-footer">DIGITAL RUGBY LEAGUE WOMEN'S · CLASSIC CUP</footer></main>;
}
