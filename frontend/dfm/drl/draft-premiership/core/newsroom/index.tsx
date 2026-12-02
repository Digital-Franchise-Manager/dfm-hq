import React, { useEffect, useState } from "react";
import { listDrlLeagueNews, type DrlNewsArticle } from "../../../../../src/utils/drlNewsroomClient";

type Props = { leagueId?: string | null; leagueName: string };

export function DraftNewsroomPanel({ leagueId = null, leagueName }: Props) {
  const [articles, setArticles] = useState<DrlNewsArticle[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!leagueId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    listDrlLeagueNews("draft", leagueId).then((items) => {
      if (!cancelled) setArticles(items);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(reason instanceof Error ? reason.message : "Unable to load this Draft newsroom.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [leagueId]);

  return <section className="drldp-module">
    <header><span>{leagueName.toUpperCase()}</span><h3>DRAFT LEAGUE NEWSROOM</h3></header>
    {!leagueId && <div className="drldp-module-state"><b>HISTORICAL ARCHIVE FEED</b><p>This archive is separate from live Draft H2H league publications.</p></div>}
    {loading && <div className="drldp-module-state"><b>LOADING LEAGUE PUBLICATIONS</b><p>Retrieving verified articles for this Draft membership.</p></div>}
    {error && <div className="drldp-module-state" role="alert"><b>NEWSROOM ACCESS UNAVAILABLE</b><p>{error}</p></div>}
    {leagueId && !loading && !error && articles.length === 0 && <div className="drldp-module-state"><b>NO PUBLISHED LEAGUE ARTICLES</b><p>This Draft league has no published newsroom articles yet.</p></div>}
    {articles.map((article) => <article className="drldp-module-state" key={article.articleId}>
      <span>ROUND {article.roundNumber} / {article.category.replaceAll("_", " ").toUpperCase()}</span>
      <b>{article.title}</b><p>{article.summary}</p><p>{article.content}</p>
      <small>{new Date(article.createdAt).toLocaleString()}</small>
    </article>)}
  </section>;
}
