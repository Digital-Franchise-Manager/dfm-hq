import React, { useEffect, useState } from "react";
import { listDrlLeagueNews, type DrlNewsArticle } from "../../../../../src/utils/drlNewsroomClient";

type Props = { leagueId: string | null; leagueName: string };

export function LeagueNewsPanel({ leagueId, leagueName }: Props) {
  const [articles, setArticles] = useState<DrlNewsArticle[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!leagueId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    listDrlLeagueNews("classic", leagueId).then((items) => {
      if (!cancelled) setArticles(items);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(reason instanceof Error ? reason.message : "Unable to load this Classic newsroom.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [leagueId]);

  return <section className="drlcc-panel">
    <div className="drlcc-panel-heading"><span>{leagueName.toUpperCase()}</span><h2>CLASSIC LEAGUE NEWS</h2></div>
    {loading && <div className="drlcc-empty"><strong>LOADING LEAGUE PUBLICATIONS</strong><p>Retrieving verified articles for this membership.</p></div>}
    {error && <div className="drlcc-empty" role="alert"><strong>NEWSROOM ACCESS UNAVAILABLE</strong><p>{error}</p></div>}
    {!loading && !error && articles.length === 0 && <div className="drlcc-empty"><strong>NO PUBLISHED LEAGUE ARTICLES</strong><p>This Classic league has no published newsroom articles yet.</p></div>}
    <div className="drlcc-news-list">{articles.map((article) => <article className="drlcc-news-article" key={article.articleId}>
      <div className="drlcc-panel-heading"><span>ROUND {article.roundNumber} / {article.category.replaceAll("_", " ").toUpperCase()}</span><h3>{article.title}</h3></div>
      <p>{article.summary}</p><div>{article.content}</div>
      <small>{new Date(article.createdAt).toLocaleString()}</small>
    </article>)}</div>
  </section>;
}
