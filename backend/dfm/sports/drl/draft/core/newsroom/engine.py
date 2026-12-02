"""Deterministic Draft newsroom publishing; no paid LLM or shared feed."""
from typing import Protocol
from datetime import date

from .models import NewsArticle, NewsCategory


class NewsroomRepository(Protocol):
    def append_once(self, article: NewsArticle) -> bool: ...
    def list_articles(self, league_id: str, limit: int = 25) -> tuple[NewsArticle, ...]: ...


class NewsroomEngine:
    mode = "draft"

    def __init__(self, repository: NewsroomRepository):
        self._repository = repository

    def publish_match_report(
        self, *, article_id: str, league_id: str, round_number: int,
        fixture_completed: bool, stats_verified: bool, title: str,
        summary: str, match_analysis: str, motm_name: str | None,
        match_award_finalised: bool, allowed_drl_franchise_names: tuple[str, ...] = (),
    ) -> NewsArticle:
        if not fixture_completed or not stats_verified:
            raise RuntimeError("match report requires a completed fixture and verified statistics")
        award_line = (
            f" Man of the Match: {motm_name}."
            if match_award_finalised and motm_name else ""
        )
        article = NewsArticle(
            article_id, "draft", league_id, round_number,
            NewsCategory.MATCH_REPORT, title, summary, match_analysis + award_line,
            allowed_drl_franchise_names=allowed_drl_franchise_names,
        )
        self._append(article)
        return article

    def publish_round_awards(
        self, *, article_id: str, league_id: str, round_number: int,
        awards_finalised: bool, title: str, summary: str, award_report: str,
        allowed_drl_franchise_names: tuple[str, ...] = (),
    ) -> NewsArticle:
        if not awards_finalised:
            raise RuntimeError(
                "weekly awards must be published together after every assigned fixture is verified"
            )
        article = NewsArticle(
            article_id, "draft", league_id, round_number,
            NewsCategory.ROUND_AWARDS, title, summary, award_report,
            allowed_drl_franchise_names=allowed_drl_franchise_names,
        )
        self._append(article)
        return article

    def publish_tuesday_round_coverage(
        self, *, article_id: str, league_id: str, round_number: int,
        publication_date: date, drl_fixtures_verified: bool,
        drl_rosters_verified: bool, nrl_matchups_verified: bool,
        nrl_team_list_inputs_verified: bool, title: str, summary: str,
        matchup_and_team_list_report: str,
        allowed_drl_franchise_names: tuple[str, ...] = (),
    ) -> NewsArticle:
        if publication_date.weekday() != 1:
            raise RuntimeError("weekly DRL matchup and team-list publication is scheduled for Tuesday")
        if not (drl_fixtures_verified and drl_rosters_verified and nrl_matchups_verified and nrl_team_list_inputs_verified):
            raise RuntimeError("Draft Tuesday coverage requires verified NRL matchups and team lists, DRL fixtures and roster ownership")
        article = NewsArticle(
            article_id, "draft", league_id, round_number,
            NewsCategory.TEAM_LIST, title, summary, matchup_and_team_list_report,
            allowed_drl_franchise_names=allowed_drl_franchise_names,
        )
        self._append(article)
        return article

    def publish_verified_editorial(
        self, *, article_id: str, league_id: str, round_number: int,
        category: NewsCategory, title: str, summary: str, content: str,
        source_verified: bool, fixture_completed: bool = False,
        stats_verified: bool = False,
        allowed_drl_franchise_names: tuple[str, ...] = (),
    ) -> NewsArticle:
        if category == NewsCategory.ROUND_AWARDS:
            raise RuntimeError("use the finalised Draft round-awards publication method")
        if category in {NewsCategory.MATCH_REPORT, NewsCategory.POST_MATCH_ANALYSIS}:
            if not fixture_completed or not stats_verified:
                raise RuntimeError("Draft match reporting requires a completed fixture and verified statistics")
        if not source_verified:
            raise RuntimeError("Draft newsroom publication requires verified source material")
        article = NewsArticle(
            article_id, "draft", league_id, round_number,
            category, title, summary, content,
            allowed_drl_franchise_names=allowed_drl_franchise_names,
        )
        self._append(article)
        return article

    def _append(self, article: NewsArticle) -> None:
        if not self._repository.append_once(article):
            raise ValueError("article has already been published")

    def feed(self, league_id: str, limit: int = 25) -> tuple[NewsArticle, ...]:
        if not league_id.strip() or not 1 <= limit <= 100:
            raise ValueError("valid league and feed limit required")
        return tuple(
            article for article in self._repository.list_articles(league_id, limit)
            if article.mode == "draft"
        )
