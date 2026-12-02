import React from "react";

type DraftPlayer = {
  referenceNumber: number;
  name: string;
  primaryPosition: string;
  secondaryPosition?: string;
  availability?: string;
  photoUrl?: string;
};
type DraftTeam = {
  name: string;
  odds?: string;
  players: readonly DraftPlayer[];
  coach?: string;
  ins?: readonly string[];
  outs?: readonly string[];
};
export type DraftWeeklyMatchup = {
  leagueName: string;
  roundNumber: number;
  home: DraftTeam;
  away: DraftTeam;
};
type DraftArticle = { title: string; summary: string; category: string; publishedAt?: string };
type DraftAward = {
  label: "MAN OF THE MATCH" | "MAN OF THE ROUND";
  winner?: string;
  detail?: string;
};

const STARTERS = [
  ["WFB", 1], ["WFB", 2], ["CTR", 3], ["CTR", 4], ["WFB", 5],
  ["HLF", 6], ["HLF", 7], ["MID", 8], ["HOK", 9], ["MID", 10],
  ["EDG", 11], ["EDG", 12], ["MID", 13],
] as const;
const INTERCHANGE = [["INT1", 14], ["INT2", 15], ["INT3", 16], ["INT4", 17]] as const;

function PlayerCell({ player, side }: { player: DraftPlayer | undefined; side: "home" | "away" }) {
  const photo = player?.photoUrl
    ? <img className="drldp-newsroom-player-photo" src={player.photoUrl} alt="" loading="lazy" />
    : <span className="drldp-newsroom-player-photo drldp-newsroom-photo-pending" aria-label="Player photo pending" />;
  const availability = player?.availability || "—";
  const secondary = player?.secondaryPosition?.trim();
  if (side === "home") {
    return <div className="drldp-newsroom-player drldp-newsroom-player-home">
      <span className="drldp-newsroom-availability">{availability}</span>{photo}
      <span className="drldp-newsroom-player-copy"><strong>{player?.name || "—"}</strong><small>{secondary ? secondary + " " : ""}{player?.primaryPosition || ""}</small></span>
    </div>;
  }
  return <div className="drldp-newsroom-player drldp-newsroom-player-away">
    <span className="drldp-newsroom-player-copy"><strong>{player?.name || "—"}</strong><small>{player?.primaryPosition || ""}{secondary ? " " + secondary : ""}</small></span>
    {photo}<span className="drldp-newsroom-availability">{availability}</span>
  </div>;
}

function MatchupRows({ home, away, references }: {
  home: DraftTeam; away: DraftTeam;
  references: readonly (readonly [string, number])[];
}) {
  return <div className="drldp-newsroom-matchup-rows">
    {references.map(([, number]) => <div className="drldp-newsroom-matchup-row" key={number}>
      <PlayerCell player={home.players.find(player => player.referenceNumber === number)} side="home" />
      <span className="drldp-newsroom-reference-number">{String(number).padStart(2, "0")}</span>
      <PlayerCell player={away.players.find(player => player.referenceNumber === number)} side="away" />
    </div>)}
  </div>;
}

export function DraftWeeklyMatchupCard({ matchup }: { matchup: DraftWeeklyMatchup }) {
  return <article className="drldp-newsroom-matchup-card">
    <div className="drldp-newsroom-matchup-league">{matchup.leagueName}</div>
    <div className="drldp-newsroom-matchup-round">ROUND {matchup.roundNumber}</div>
    <div className="drldp-newsroom-matchup-teams">
      <strong>{matchup.home.name} <small>{matchup.home.odds ? "[" + matchup.home.odds + "]" : ""}</small></strong>
      <span>VS</span>
      <strong>{matchup.away.name} <small>{matchup.away.odds ? "[" + matchup.away.odds + "]" : ""}</small></strong>
    </div>
    <MatchupRows home={matchup.home} away={matchup.away} references={STARTERS} />
    <h4 className="drldp-newsroom-subheading">INTERCHANGE</h4>
    <MatchupRows home={matchup.home} away={matchup.away} references={INTERCHANGE} />
    <div className="drldp-newsroom-coaches"><strong>{matchup.home.coach || "COACH TBC"}</strong><span>COACH</span><strong>{matchup.away.coach || "COACH TBC"}</strong></div>
    <div className="drldp-newsroom-ins-outs">
      <section><h4>{matchup.home.name} — INS</h4><p>{matchup.home.ins?.join(", ") || "No verified ins published"}</p><h4>{matchup.home.name} — OUTS</h4><p>{matchup.home.outs?.join(", ") || "No verified outs published"}</p></section>
      <section><h4>{matchup.away.name} — INS</h4><p>{matchup.away.ins?.join(", ") || "No verified ins published"}</p><h4>{matchup.away.name} — OUTS</h4><p>{matchup.away.outs?.join(", ") || "No verified outs published"}</p></section>
    </div>
  </article>;
}

export function DraftNewsroomPanel({
  leagueName = "SELECTED DRAFT LEAGUE",
  matchups = [], articles = [], awards = [],
}: {
  leagueName?: string;
  matchups?: readonly DraftWeeklyMatchup[];
  articles?: readonly DraftArticle[];
  awards?: readonly DraftAward[];
}) {
  return <section className="drldp-module">
    <header><span>LEAGUE PUBLICATIONS</span><h3>{leagueName} NEWSROOM</h3></header>
    <section className="drldp-newsroom-section">
      <h4>DRL WEEKLY MATCHUPS &amp; TEAM LISTS</h4>
      <p className="drldp-newsroom-schedule">Weekly DRL fixtures and franchise team lists are published on Tuesday. Updates follow when verified selections change.</p>
      {matchups.length ? matchups.map((matchup, index) => <DraftWeeklyMatchupCard key={matchup.roundNumber + "-" + index} matchup={matchup} />)
        : <div className="drldp-module-state"><b>DRL FIXTURE AND TEAM-LIST FEED NOT CONNECTED</b><p>Matchups are built from the selected league's DRL fixtures, registered franchise ownership and verified player selections. Only DRL franchise names appear in this publication.</p></div>}
    </section>
    <section className="drldp-newsroom-section">
      <h4>LEAGUE PLAYER AWARDS</h4>
      <div className="drldp-newsroom-awards">
        {(["MAN OF THE MATCH", "MAN OF THE ROUND"] as const).map(label => {
          const award = awards.find(item => item.label === label);
          return <article key={label}><span>{label}</span><strong>{award?.winner || "AWAITING FINAL SCORES"}</strong><small>{award?.detail || "Only eligible players whose scores counted toward their franchise total can receive this award."}</small></article>;
        })}
      </div>
    </section>
    <section className="drldp-newsroom-section">
      <h4>LEAGUE NEWS &amp; ANALYSIS</h4>
      {articles.length ? articles.map((article, index) => <article className="drldp-newsroom-article" key={article.title + index}><span>{article.category}{article.publishedAt ? " · " + article.publishedAt : ""}</span><h4>{article.title}</h4><p>{article.summary}</p></article>)
        : <div className="drldp-module-state"><b>EDITORIAL FEED NOT CONNECTED</b><p>Player availability, injuries, transfers, suspensions, retirements, form, previews, results and post-match analysis will appear when verified source material is available.</p></div>}
    </section>
  </section>;
}
