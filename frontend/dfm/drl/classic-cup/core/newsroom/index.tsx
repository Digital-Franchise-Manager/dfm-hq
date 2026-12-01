import React from "react";

export type MatchupPlayer = {
  referenceNumber: number;
  name: string;
  primaryPosition: string;
  secondaryPosition?: string;
  availability?: string;
  photoUrl?: string;
};

export type MatchupTeam = {
  name: string;
  odds?: string;
  players: readonly MatchupPlayer[];
  coach?: string;
  ins?: readonly string[];
  outs?: readonly string[];
};

export type ClassicWeeklyMatchup = {
  leagueName: string;
  roundNumber: number;
  home: MatchupTeam;
  away: MatchupTeam;
};

export type ClassicNewsItem = {
  title: string;
  summary: string;
  category: string;
  publishedAt?: string;
};

export type ClassicAwardSummary = {
  label: "DRL MAN OF THE MATCH" | "DRL MAN OF THE ROUND" | "HIGHEST-SCORING DRL TEAM";
  winner?: string;
  detail?: string;
};

const STARTERS = [
  ["WFB", 1], ["WFB", 2], ["CTR", 3], ["CTR", 4], ["WFB", 5],
  ["HLF", 6], ["HLF", 7], ["MID", 8], ["HOK", 9], ["MID", 10],
  ["EDG", 11], ["EDG", 12], ["MID", 13],
] as const;
const INTERCHANGE = [["INT1", 14], ["INT2", 15], ["INT3", 16], ["INT4", 17]] as const;
const EMERGENCY = [["EMG1", 18], ["EMG2", 19], ["EMG3", 20], ["EMG4", 21]] as const;

function PlayerCell({ player, side }: { player?: MatchupPlayer; side: "home" | "away" }) {
  const photo = player?.photoUrl
    ? <img className="drl-newsroom-player-photo" src={player.photoUrl} alt="" loading="lazy" />
    : <span className="drl-newsroom-player-photo drl-newsroom-photo-pending" aria-label="Player photo pending" />;
  const availability = player?.availability || "—";
  const secondary = player?.secondaryPosition?.trim();
  if (side === "home") {
    return <div className="drl-newsroom-player drl-newsroom-player-home">
      <span className="drl-newsroom-availability">{availability}</span>{photo}
      <span className="drl-newsroom-player-copy"><strong>{player?.name || "—"}</strong><small>{secondary ? secondary + " " : ""}{player?.primaryPosition || ""}</small></span>
    </div>;
  }
  return <div className="drl-newsroom-player drl-newsroom-player-away">
    <span className="drl-newsroom-player-copy"><strong>{player?.name || "—"}</strong><small>{player?.primaryPosition || ""}{secondary ? " " + secondary : ""}</small></span>
    {photo}<span className="drl-newsroom-availability">{availability}</span>
  </div>;
}

function MatchupRows({
  home, away, references,
}: {
  home: MatchupTeam;
  away: MatchupTeam;
  references: readonly (readonly [string, number])[];
}) {
  return <div className="drl-newsroom-matchup-rows">
    {references.map(([position, number]) => (
      <div className="drl-newsroom-matchup-row" key={number}>
        <PlayerCell player={home.players.find(player => player.referenceNumber === number)} side="home" />
        <span className="drl-newsroom-reference-number">{String(number).padStart(2, "0")}</span>
        <PlayerCell player={away.players.find(player => player.referenceNumber === number)} side="away" />
        <span className="drl-newsroom-position-hint">{position}</span>
      </div>
    ))}
  </div>;
}

export function ClassicWeeklyMatchupCard({ matchup }: { matchup: ClassicWeeklyMatchup }) {
  return <article className="drl-newsroom-matchup-card">
    <div className="drl-newsroom-matchup-league">{matchup.leagueName}</div>
    <div className="drl-newsroom-matchup-round">ROUND {matchup.roundNumber}</div>
    <div className="drl-newsroom-matchup-teams">
      <strong>{matchup.home.name} <small>{matchup.home.odds ? "[" + matchup.home.odds + "]" : ""}</small></strong>
      <span>VS</span>
      <strong>{matchup.away.name} <small>{matchup.away.odds ? "[" + matchup.away.odds + "]" : ""}</small></strong>
    </div>
    <MatchupRows home={matchup.home} away={matchup.away} references={STARTERS} />
    <h4 className="drl-newsroom-subheading">INTERCHANGE</h4>
    <MatchupRows home={matchup.home} away={matchup.away} references={INTERCHANGE} />
    <h4 className="drl-newsroom-subheading">EMERGENCY</h4>
    <MatchupRows home={matchup.home} away={matchup.away} references={EMERGENCY} />
    <div className="drl-newsroom-coaches"><strong>{matchup.home.coach || "COACH TBC"}</strong><span>COACH</span><strong>{matchup.away.coach || "COACH TBC"}</strong></div>
    <div className="drl-newsroom-ins-outs">
      <section><h4>{matchup.home.name} — INS</h4><p>{matchup.home.ins?.join(", ") || "No verified ins published"}</p><h4>{matchup.home.name} — OUTS</h4><p>{matchup.home.outs?.join(", ") || "No verified outs published"}</p></section>
      <section><h4>{matchup.away.name} — INS</h4><p>{matchup.away.ins?.join(", ") || "No verified ins published"}</p><h4>{matchup.away.name} — OUTS</h4><p>{matchup.away.outs?.join(", ") || "No verified outs published"}</p></section>
    </div>
  </article>;
}

export function LeagueNewsPanel({
  matchups = [], articles = [], awards = [],
}: {
  matchups?: readonly ClassicWeeklyMatchup[];
  articles?: readonly ClassicNewsItem[];
  awards?: readonly ClassicAwardSummary[];
}) {
  return <section className="drlcc-panel">
    <div className="drlcc-panel-heading"><span>SELECTED LEAGUE</span><h2>CLASSIC NEWSROOM</h2></div>
    <section className="drl-newsroom-section">
      <h3>NRL WEEKLY MATCHUPS &amp; TEAM LISTS</h3>
      <p className="drl-newsroom-schedule">Official weekly matchups and team lists are scheduled for Tuesday, with verified late changes published as updates.</p>
      {matchups.length ? matchups.map((matchup, index) => <ClassicWeeklyMatchupCard key={matchup.roundNumber + "-" + index} matchup={matchup} />)
        : <div className="drlcc-empty"><strong>OFFICIAL NRL TEAM-LIST FEED NOT CONNECTED</strong><p>Only verified NRL fixtures, odds and announced team lists will be displayed. No player selections or prices are fabricated.</p></div>}
    </section>
    <section className="drl-newsroom-section">
      <h3>DRL ROUND AWARDS</h3>
      <div className="drl-newsroom-award-grid">
        {(["DRL MAN OF THE MATCH", "DRL MAN OF THE ROUND", "HIGHEST-SCORING DRL TEAM"] as const).map(label => {
          const award = awards.find(item => item.label === label);
          return <article key={label}><span>{label}</span><strong>{award?.winner || "AWAITING VERIFIED RESULTS"}</strong><small>{award?.detail || "Published after the relevant scores are finalised."}</small></article>;
        })}
      </div>
    </section>
    <section className="drl-newsroom-section">
      <h3>CLASSIC NRL NEWS &amp; ANALYSIS</h3>
      {articles.length ? articles.map((article, index) => <article className="drl-newsroom-article" key={article.title + index}><span>{article.category}{article.publishedAt ? " · " + article.publishedAt : ""}</span><h4>{article.title}</h4><p>{article.summary}</p></article>)
        : <div className="drlcc-empty"><strong>EDITORIAL FEED NOT CONNECTED</strong><p>Injuries, transfers, contract reports, suspensions, retirements, player form, match previews, results and post-game analysis will appear when verified source material is available.</p></div>}
    </section>
  </section>;
}
