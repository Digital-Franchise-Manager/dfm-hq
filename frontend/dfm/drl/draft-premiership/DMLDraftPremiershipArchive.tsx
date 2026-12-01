import React, { useMemo, useState } from "react";
import archiveData from "./data/dml-draft-premiership-2026.json";
import { DraftNewsroomPanel } from "./core/newsroom";
import "./DMLDraftPremiershipArchive.css";

type Tab = "overview" | "newsroom" | "ladder" | "fixtures" | "finals" | "rosters" | "transactions";
type Player = { id: number; name: string; positions: number[]; clubId: number };
type Franchise = { teamId: number; name: string; totalFantasyPoints: number };
type LadderRow = {
  rank: number; teamId: number; teamName: string; leaguePoints: number; totalFantasyPoints: number;
  scoreflow: Record<string, number>; opponentScoreflow: Record<string, number>;
  leagueScoreflow: Record<string, number>; rankHistory: Record<string, number>;
};
type Match = {
  round: number; teamAId: number; teamAName: string; teamAScore: number | null;
  teamBId: number; teamBName: string; teamBScore: number | null;
  status: string; winnerTeamId: number | null;
};
type CurrentLineup = {
  "1"?: number[]; "2"?: number[]; "3"?: number[]; "4"?: number[]; "5"?: number[]; "6"?: number[];
  bench?: number[]; captain?: number; vice_captain?: number; emergency?: Record<string, number>;
};
type RoundLineup = { players: number[]; captain: number };
type TeamLineup = {
  teamId: number; teamName: string; currentLineup: CurrentLineup;
  roundScoringLineups: Record<string, RoundLineup>;
};
type Transaction = {
  eventIndex: number; round: number; type: "Add" | "Drop" | "Trade"; playerId: number;
  from: string | null; fromTeamId: number | null; to: string | null; toTeamId: number | null;
  date: string; dateIso: string; externalId: number | null;
};

const data = archiveData as unknown as {
  competition: {
    name: string; season: number; franchiseCount: number; regularSeasonRounds: number;
    finalsStartRound: number; finalsRounds: number; totalRounds: number; finalsFormat: number;
    finalsGameCount: number; matchCount: number; transactionCount: number;
    championTeamId: number; championName: string; runnerUpTeamId: number; runnerUpName: string;
    grandFinal: { round: number; winnerTeamId: number; winnerName: string; winnerScore: number; runnerUpTeamId: number; runnerUpName: string; runnerUpScore: number };
  };
  franchises: Franchise[]; ladder: LadderRow[]; matches: Match[]; lineups: TeamLineup[];
  transactions: Transaction[]; players: Record<string, Player>;
  finals: { format: number; startRound: number; topEight: { seed: number; teamId: number; teamName: string }[] };
};

const positionLabels: Record<number, string> = { 1: "HOK", 2: "MID", 3: "EDG", 4: "HLF", 5: "CTR", 6: "WFB" };
const positionGroups: { key: keyof CurrentLineup; label: string }[] = [
  { key: "6", label: "WFB" }, { key: "5", label: "CTR" }, { key: "4", label: "HLF" },
  { key: "3", label: "EDG" }, { key: "2", label: "MID" }, { key: "1", label: "HOK" }
];
const rounds = Array.from({ length: data.competition.totalRounds }, (_, index) => index + 1);
const numberFormat = new Intl.NumberFormat("en-AU");

function stageName(round: number): string {
  if (round <= 23) return "Regular season";
  if (round === 24) return "Qualifying & elimination finals";
  if (round === 25) return "Semi-finals";
  if (round === 26) return "Preliminary finals";
  return "Grand final";
}

export default function DMLDraftPremiershipArchive({ onExit }: { onExit: () => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [selectedRound, setSelectedRound] = useState(27);
  const [selectedTeamId, setSelectedTeamId] = useState(1465);
  const [lineupMode, setLineupMode] = useState<"current" | "round">("current");
  const [lineupRound, setLineupRound] = useState(27);
  const [transactionType, setTransactionType] = useState<"ALL" | "Add" | "Drop" | "Trade">("ALL");
  const [transactionTeam, setTransactionTeam] = useState("ALL");
  const [transactionSearch, setTransactionSearch] = useState("");
  const [visibleTransactions, setVisibleTransactions] = useState(100);

  const franchiseById = useMemo(() => new Map(data.franchises.map((team) => [team.teamId, team.name])), []);
  const ladderRows = useMemo(() => data.ladder.map((team) => {
    const played = Object.entries(team.leagueScoreflow ?? {});
    const wins = played.filter(([, points]) => points === 2).length;
    const draws = played.filter(([, points]) => points === 1).length;
    const losses = played.filter(([, points]) => points === 0).length;
    const forPoints = played.reduce((sum, [round]) => sum + (team.scoreflow[round] ?? 0), 0);
    const againstPoints = played.reduce((sum, [round]) => sum + (team.opponentScoreflow[round] ?? 0), 0);
    return { ...team, played: played.length, wins, draws, losses, forPoints, againstPoints, difference: forPoints - againstPoints };
  }).sort((a, b) => a.rank - b.rank), []);
  const selectedTeam = data.franchises.find((team) => team.teamId === selectedTeamId) ?? data.franchises[0];
  const selectedLineup = data.lineups.find((team) => team.teamId === selectedTeamId);
  const currentLineup = selectedLineup?.currentLineup;
  const roundLineup = selectedLineup?.roundScoringLineups[String(lineupRound)];
  const roundMatches = data.matches.filter((match) => match.round === selectedRound);
  const finalsMatches = data.matches.filter((match) => match.round >= data.competition.finalsStartRound);
  const transactionCounts = useMemo(() => ({
    Add: data.transactions.filter((item) => item.type === "Add").length,
    Drop: data.transactions.filter((item) => item.type === "Drop").length,
    Trade: data.transactions.filter((item) => item.type === "Trade").length,
    tradeDeals: new Set(data.transactions.filter((item) => item.type === "Trade").map((item) => item.externalId).filter((id): id is number => id !== null)).size
  }), []);
  const filteredTransactions = useMemo(() => {
    const query = transactionSearch.trim().toLowerCase();
    return [...data.transactions].reverse().filter((item) => {
      if (transactionType !== "ALL" && item.type !== transactionType) return false;
      if (transactionTeam !== "ALL") {
        const teamId = Number(transactionTeam);
        if (item.fromTeamId !== teamId && item.toTeamId !== teamId) return false;
      }
      if (!query) return true;
      const playerName = data.players[String(item.playerId)]?.name ?? "";
      return [playerName, item.from ?? "", item.to ?? "", item.date, String(item.round)]
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [transactionType, transactionTeam, transactionSearch]);

  const playerName = (id: number) => data.players[String(id)]?.name ?? `Player #${id}`;
  const playerPositions = (id: number) => (data.players[String(id)]?.positions ?? [])
    .map((position) => positionLabels[position]).filter(Boolean).join(" / ");
  const teamName = (id: number) => franchiseById.get(id) ?? "Unknown franchise";

  const renderPlayer = (id: number, options?: { captain?: boolean; vice?: boolean; position?: string }) => (
    <div className="dml-player-row" key={`${id}-${options?.position ?? "player"}`}>
      <div className="dml-player-copy">
        <strong>{playerName(id)}</strong>
        <small>{options?.position ?? playerPositions(id)}</small>
      </div>
      <div className="dml-player-tags">
        {options?.captain && <span className="dml-player-tag">C</span>}
        {options?.vice && <span className="dml-player-tag dml-player-tag-muted">VC</span>}
      </div>
    </div>
  );

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" }, { id: "newsroom", label: "Newsroom" }, { id: "ladder", label: "Final ladder" },
    { id: "fixtures", label: "Fixtures & results" }, { id: "finals", label: "Finals series" },
    { id: "rosters", label: "Franchise rosters" }, { id: "transactions", label: "Transactions" }
  ];

  return (
    <section className="dml-archive">
      <div className="dml-archive-heading">
        <div>
          <span className="dml-archive-kicker">2026 SEASON ARCHIVE / READ ONLY</span>
          <h2>DML DRAFT PREMIERSHIP <em>2026.</em></h2>
          <p>Verified season records across 14 franchises, 27 rounds and the complete finals series.</p>
        </div>
        <button className="dml-archive-return" onClick={onExit}>← LEAGUE LIST</button>
      </div>

      <nav className="dml-archive-tabs" aria-label="Season archive sections">
        {tabs.map((item) => (
          <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)} aria-pressed={tab === item.id}>
            {item.label}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="dml-archive-view">
          <section className="dml-archive-champion">
            <div className="dml-archive-champion-copy">
              <span className="dml-archive-kicker">2026 GRAND FINAL CHAMPIONS</span>
              <h3>{data.competition.championName}</h3>
              <p>Season champion · Round {data.competition.grandFinal.round}</p>
            </div>
            <div className="dml-archive-score">
              <div><strong>{numberFormat.format(data.competition.grandFinal.winnerScore)}</strong><span>{data.competition.grandFinal.winnerName}</span></div>
              <b>—</b>
              <div><strong>{numberFormat.format(data.competition.grandFinal.runnerUpScore)}</strong><span>{data.competition.grandFinal.runnerUpName}</span></div>
            </div>
          </section>

          <div className="dml-archive-metrics">
            <div><strong>{data.competition.franchiseCount}</strong><span>FRANCHISES</span></div>
            <div><strong>{data.competition.totalRounds}</strong><span>ROUNDS</span></div>
            <div><strong>{numberFormat.format(data.competition.matchCount)}</strong><span>MATCHES</span></div>
            <div><strong>{numberFormat.format(data.competition.transactionCount)}</strong><span>TRANSACTIONS</span></div>
          </div>

          <div className="dml-archive-grid">
            <section className="dml-archive-panel">
              <header><span>FINAL COMPETITION LADDER</span><h3>TOP THREE</h3></header>
              <div className="dml-archive-top-three">
                {ladderRows.slice(0, 3).map((team) => (
                  <div className="dml-archive-top-row" key={team.teamId}>
                    <b>{String(team.rank).padStart(2, "0")}</b>
                    <strong>{team.teamName}</strong>
                    <span>{team.leaguePoints} PTS</span>
                  </div>
                ))}
              </div>
              <button className="dml-archive-text-button" onClick={() => setTab("ladder")}>VIEW FULL LADDER ↗</button>
            </section>
            <section className="dml-archive-panel">
              <header><span>COMPETITION FORMAT</span><h3>SEASON STRUCTURE</h3></header>
              <div className="dml-archive-format">
                <div><b>01–23</b><span>Regular season</span></div>
                <div><b>24–27</b><span>Top 8 finals series</span></div>
                <div><b>09</b><span>Finals matches</span></div>
              </div>
              <p className="dml-archive-note">Finals began in Round 24. The Grand Final was decided in Round 27.</p>
            </section>
          </div>
        </div>
      )}

      {tab === "newsroom" && <div className="dml-archive-view"><DraftNewsroomPanel leagueName={data.competition.name} /></div>}

      {tab === "ladder" && (
        <div className="dml-archive-view">
          <div className="dml-archive-section-heading">
            <div><span className="dml-archive-kicker">ROUND 27 / FINAL SNAPSHOT</span><h3>FINAL LADDER</h3></div>
            <span className="dml-archive-count">14 FRANCHISES</span>
          </div>
          <div className="dml-archive-table-wrap">
            <table className="dml-archive-table">
              <thead><tr><th>POS</th><th>FRANCHISE</th><th>P</th><th>W</th><th>D</th><th>L</th><th>PF</th><th>PA</th><th>DIFF</th><th>PTS</th><th>FANTASY PTS</th></tr></thead>
              <tbody>
                {ladderRows.map((team) => (
                  <tr key={team.teamId} className={team.teamId === data.competition.championTeamId ? "dml-archive-champion-row" : ""}>
                    <td>{String(team.rank).padStart(2, "0")}</td><td><strong>{team.teamName}</strong></td>
                    <td>{team.played}</td><td>{team.wins}</td><td>{team.draws}</td><td>{team.losses}</td>
                    <td>{numberFormat.format(team.forPoints)}</td><td>{numberFormat.format(team.againstPoints)}</td>
                    <td>{team.difference > 0 ? "+" : ""}{numberFormat.format(team.difference)}</td>
                    <td><strong>{team.leaguePoints}</strong></td><td>{numberFormat.format(team.totalFantasyPoints)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="dml-archive-note">P = head-to-head games played. PF, PA and DIFF use only recorded league fixtures; total fantasy points include each franchise’s round-by-round fantasy scores.</p>
        </div>
      )}

      {tab === "fixtures" && (
        <div className="dml-archive-view">
          <div className="dml-archive-section-heading">
            <div><span className="dml-archive-kicker">27-ROUND FIXTURE RECORD</span><h3>FIXTURES & RESULTS</h3></div>
            <label className="dml-archive-select-label">ROUND
              <select value={selectedRound} onChange={(event) => setSelectedRound(Number(event.target.value))}>
                {rounds.map((round) => <option key={round} value={round}>ROUND {round}</option>)}
              </select>
            </label>
          </div>
          <div className="dml-archive-round-banner"><strong>ROUND {selectedRound}</strong><span>{stageName(selectedRound)}</span><b>{roundMatches.length} {roundMatches.length === 1 ? "MATCH" : "MATCHES"}</b></div>
          <div className="dml-archive-match-list">
            {roundMatches.map((match, index) => (
              <article className="dml-archive-match" key={`${match.round}-${match.teamAId}-${match.teamBId}`}>
                <span className="dml-archive-match-index">{String(index + 1).padStart(2, "0")}</span>
                <div className={match.winnerTeamId === match.teamAId ? "dml-archive-match-team winner" : "dml-archive-match-team"}>
                  <strong>{teamName(match.teamAId)}</strong><b>{match.teamAScore ?? "—"}</b>
                </div>
                <span className="dml-archive-versus">VS</span>
                <div className={match.winnerTeamId === match.teamBId ? "dml-archive-match-team winner" : "dml-archive-match-team"}>
                  <strong>{teamName(match.teamBId)}</strong><b>{match.teamBScore ?? "—"}</b>
                </div>
                <span className="dml-archive-match-status">{match.status === "final" ? "FINAL" : match.status === "draw" ? "DRAW" : "UNAVAILABLE"}</span>
              </article>
            ))}
          </div>
          {roundMatches.length === 0 && <div className="dml-archive-empty">No fixture records were captured for this round.</div>}
        </div>
      )}

      {tab === "finals" && (
        <div className="dml-archive-view">
          <div className="dml-archive-section-heading">
            <div><span className="dml-archive-kicker">TOP 8 / ROUNDS 24–27</span><h3>FINALS SERIES</h3></div>
            <span className="dml-archive-count">9 FINALS MATCHES</span>
          </div>
          <section className="dml-archive-panel">
            <header><span>QUALIFIED AFTER ROUND 23</span><h3>TOP EIGHT</h3></header>
            <div className="dml-archive-seeds">
              {data.finals.topEight.map((team) => (
                <div key={team.teamId}><b>{String(team.seed).padStart(2, "0")}</b><span>{team.teamName}</span></div>
              ))}
            </div>
          </section>
          {[24, 25, 26, 27].map((round) => (
            <section className="dml-archive-finals-round" key={round}>
              <div className="dml-archive-finals-round-heading"><span>ROUND {round}</span><strong>{stageName(round)}</strong></div>
              <div className="dml-archive-match-list">
                {finalsMatches.filter((match) => match.round === round).map((match) => (
                  <article className="dml-archive-match" key={`${match.round}-${match.teamAId}-${match.teamBId}`}>
                    <span className="dml-archive-match-index">{String(match.round).padStart(2, "0")}</span>
                    <div className={match.winnerTeamId === match.teamAId ? "dml-archive-match-team winner" : "dml-archive-match-team"}>
                      <strong>{teamName(match.teamAId)}</strong><b>{match.teamAScore ?? "—"}</b>
                    </div>
                    <span className="dml-archive-versus">VS</span>
                    <div className={match.winnerTeamId === match.teamBId ? "dml-archive-match-team winner" : "dml-archive-match-team"}>
                      <strong>{teamName(match.teamBId)}</strong><b>{match.teamBScore ?? "—"}</b>
                    </div>
                    <span className="dml-archive-match-status">{match.winnerTeamId ? "FINAL" : "NO RESULT"}</span>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {tab === "rosters" && (
        <div className="dml-archive-view">
          <div className="dml-archive-section-heading">
            <div><span className="dml-archive-kicker">14 FRANCHISES / PLAYER RECORDS</span><h3>FRANCHISE ROSTERS</h3></div>
            <label className="dml-archive-select-label">FRANCHISE
              <select value={selectedTeamId} onChange={(event) => setSelectedTeamId(Number(event.target.value))}>
                {data.franchises.slice().sort((a, b) => a.name.localeCompare(b.name)).map((team) => <option key={team.teamId} value={team.teamId}>{team.name}</option>)}
              </select>
            </label>
          </div>
          <div className="dml-archive-roster-toolbar">
            <div><button className={lineupMode === "current" ? "active" : ""} onClick={() => setLineupMode("current")}>SEASON ROSTER</button><button className={lineupMode === "round" ? "active" : ""} onClick={() => setLineupMode("round")}>ROUND LINEUP</button></div>
            {lineupMode === "round" && <label className="dml-archive-select-label">ROUND
              <select value={lineupRound} onChange={(event) => setLineupRound(Number(event.target.value))}>{rounds.map((round) => <option key={round} value={round}>ROUND {round}</option>)}</select>
            </label>}
          </div>
          <section className="dml-archive-panel">
            <header><span>SELECTED FRANCHISE</span><h3>{selectedTeam?.name ?? selectedLineup?.teamName}</h3></header>
            {lineupMode === "current" && currentLineup && (
              <>
                <div className="dml-archive-roster-meta">
                  {currentLineup.captain ? <span>CAPTAIN · <strong>{playerName(currentLineup.captain)}</strong></span> : <span>CAPTAIN · NOT RECORDED</span>}
                  {currentLineup.vice_captain ? <span>VICE-CAPTAIN · <strong>{playerName(currentLineup.vice_captain)}</strong></span> : <span>VICE-CAPTAIN · NOT RECORDED</span>}
                </div>
                <div className="dml-archive-position-grid">
                  {positionGroups.map((group) => {
                    const ids = (currentLineup[group.key] as number[] | undefined) ?? [];
                    return <div className="dml-archive-position-group" key={group.label}><span>{group.label}</span>{ids.length ? ids.map((id) => renderPlayer(id, { captain: id === currentLineup.captain, vice: id === currentLineup.vice_captain })) : <small>—</small>}</div>;
                  })}
                </div>
                <div className="dml-archive-roster-lower">
                  <div><header><span>INTERCHANGE</span><h4>BENCH</h4></header>{(currentLineup.bench ?? []).map((id) => renderPlayer(id))}</div>
                  <div><header><span>EMERGENCY COVER</span><h4>BY POSITION</h4></header>{Object.entries(currentLineup.emergency ?? {}).filter(([, id]) => id > 0).map(([code, id]) => renderPlayer(id, { position: positionLabels[Number(code)] ?? `POSITION ${code}` }))}{Object.values(currentLineup.emergency ?? {}).every((id) => id === 0) && <small>No emergency selections recorded.</small>}</div>
                </div>
              </>
            )}
            {lineupMode === "round" && roundLineup && (
              <>
                <div className="dml-archive-roster-meta"><span>ROUND {lineupRound} · {stageName(lineupRound)}</span><span>CAPTAIN · <strong>{roundLineup.captain ? playerName(roundLineup.captain) : "NOT RECORDED"}</strong></span></div>
                <div className="dml-archive-round-player-grid">{roundLineup.players.map((id) => renderPlayer(id, { captain: id === roundLineup.captain }))}</div>
              </>
            )}
            {lineupMode === "round" && !roundLineup && <div className="dml-archive-empty">No scoring lineup was captured for this franchise in Round {lineupRound}.</div>}
          </section>
          <p className="dml-archive-note">Roster records are read-only snapshots. Position labels are resolved from the 2026 player records; no Classic Cup squad rules are applied to Draft data.</p>
        </div>
      )}

      {tab === "transactions" && (
        <div className="dml-archive-view">
          <div className="dml-archive-section-heading">
            <div><span>568 RECORDED EVENTS</span><h3>TRANSACTION HISTORY</h3></div>
            <span className="dml-archive-count">{filteredTransactions.length} MATCHING</span>
          </div>
          <div className="dml-archive-transaction-stats">
            <div><strong>{transactionCounts.tradeDeals}</strong><span>TRADE DEALS</span></div>
            <div><strong>{transactionCounts.Add}</strong><span>ADDS</span></div>
            <div><strong>{transactionCounts.Drop}</strong><span>DROPS</span></div>
          </div>
          <div className="dml-archive-filters">
            <input value={transactionSearch} onChange={(event) => { setTransactionSearch(event.target.value); setVisibleTransactions(100); }} placeholder="Search player or franchise" aria-label="Search transactions" />
            <select value={transactionType} onChange={(event) => { setTransactionType(event.target.value as typeof transactionType); setVisibleTransactions(100); }} aria-label="Filter transaction type">
              <option value="ALL">ALL TYPES</option><option value="Trade">TRADES</option><option value="Add">ADDS</option><option value="Drop">DROPS</option>
            </select>
            <select value={transactionTeam} onChange={(event) => { setTransactionTeam(event.target.value); setVisibleTransactions(100); }} aria-label="Filter franchise">
              <option value="ALL">ALL FRANCHISES</option>
              {data.franchises.slice().sort((a, b) => a.name.localeCompare(b.name)).map((team) => <option key={team.teamId} value={team.teamId}>{team.name}</option>)}
            </select>
          </div>
          <div className="dml-archive-transaction-list">
            {filteredTransactions.slice(0, visibleTransactions).map((item) => (
              <article className="dml-archive-transaction" key={item.eventIndex}>
                <div className="dml-archive-transaction-top"><span className={`dml-archive-type dml-archive-type-${item.type.toLowerCase()}`}>{item.type}</span><span>ROUND {item.round}</span><time>{item.date}</time></div>
                <strong>{playerName(item.playerId)}</strong>
                <div className="dml-archive-transaction-flow"><span>{item.from ?? "—"}</span><b>→</b><span>{item.to ?? "—"}</span></div>
              </article>
            ))}
          </div>
          {filteredTransactions.length > visibleTransactions && <button className="dml-archive-load-more" onClick={() => setVisibleTransactions((count) => count + 100)}>LOAD MORE TRANSACTIONS</button>}
          {filteredTransactions.length === 0 && <div className="dml-archive-empty">No transactions match those filters.</div>}
          <p className="dml-archive-note">The source records four distinct trade IDs across ten individual trade-event rows, plus Add and Drop events. It does not distinguish RFA and FA market classifications, so those have not been inferred.</p>
        </div>
      )}

      <footer className="dml-archive-footer">
        <span>DIGITAL RUGBY LEAGUE</span>
        <span>2026 HISTORICAL SEASON RECORD · READ ONLY</span>
      </footer>
    </section>
  );
}
