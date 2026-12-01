"""Deterministic Classic newsroom publishing; no paid LLM or shared feed."""
from typing import Protocol
from datetime import date

from .models import NewsArticle, NewsCategory


CLASSIC_CUP_NEWSROOM_SCOPE_ID = "drl-classic-cup"


class NewsroomRepository(Protocol):
    def append_once(self, article: NewsArticle) -> bool: ...
    def list_articles(self, league_id: str, limit: int = 25) -> tuple[NewsArticle, ...]: ...


class NewsroomEngine:
    mode = "classic"

    def __init__(self, repository: NewsroomRepository):
        self._repository = repository

    def publish_nrl_award(
        self, *, article_id: str, round_number: int, award_type: str,
        player_name: str, title: str, summary: str, content: str,
        result_verified: bool, source_attribution: tuple[str, ...],
        fixture_completed: bool = False, round_finalised: bool = False,
    ) -> NewsArticle:
        """Publish verified NRL MOTM/MOTR recognition in the Classic Cup newsroom."""
        if award_type not in {"match", "round"}:
            raise ValueError("NRL award type must be match or round")
        if not result_verified or not source_attribution:
            raise RuntimeError("NRL awards require verified results and source attribution")
        if award_type == "match" and not fixture_completed:
            raise RuntimeError("NRL Man of the Match requires a completed fixture")
        if award_type == "round" and not round_finalised:
            raise RuntimeError("NRL Man of the Round requires the full round to be finalised")
        if not player_name.strip() or round_number < 1:
            raise ValueError("NRL award winner and valid round are required")
        award_content = content if player_name.casefold() in content.casefold() else f"{player_name}: {content}"
        award_content += "\\n\\nSources: " + "; ".join(source_attribution)
        article = NewsArticle(
            article_id, "classic", CLASSIC_CUP_NEWSROOM_SCOPE_ID, round_number,
            NewsCategory.ROUND_AWARDS, title, summary, award_content,
        )
        self._append(article)
        return article

    def classic_cup_feed(self, limit: int = 25) -> tuple[NewsArticle, ...]:
        if not 1 <= limit <= 100:
            raise ValueError("feed limit must be between 1 and 100")
        return tuple(
            article for article in self._repository.list_articles(CLASSIC_CUP_NEWSROOM_SCOPE_ID, limit)
            if article.mode == "classic"
        )


    def publish_match_report(
        self, *, article_id: str, league_id: str, round_number: int,
        fixture_completed: bool, stats_verified: bool, title: str,
        summary: str, match_analysis: str, motm_name: str | None,
        match_award_finalised: bool,
    ) -> NewsArticle:
        if not fixture_completed or not stats_verified:
            raise RuntimeError("match report requires a completed fixture and verified statistics")
        award_line = (
            f" Man of the Match: {motm_name}."
            if match_award_finalised and motm_name else ""
        )
        article = NewsArticle(
            article_id, "classic", league_id, round_number,
            NewsCategory.MATCH_REPORT, title, summary, match_analysis + award_line,
        )
        self._append(article)
        return article

    def publish_match_awards(
        self, *, article_id: str, league_id: str, round_number: int,
        fixture_completed: bool, stats_verified: bool,
        title: str, summary: str, award_report: str,
    ) -> NewsArticle:
        if not fixture_completed or not stats_verified:
            raise RuntimeError("Classic Man of the Match requires a completed fixture and verified statistics")
        article = NewsArticle(
            article_id, "classic", league_id, round_number,
            NewsCategory.MATCH_AWARDS, title, summary, award_report,
        )
        self._append(article)
        return article

    def publish_highest_scoring_drl_team(
        self, *, article_id: str, league_id: str, round_number: int,
        team_scores: dict[str, float], round_finalised: bool,
        scores_verified: bool, title: str, summary: str,
    ) -> NewsArticle:
        if not round_finalised or not scores_verified:
            raise RuntimeError("highest-scoring DRL team requires finalised and verified round scores")
        if not team_scores or any(not name.strip() for name in team_scores):
            raise ValueError("verified DRL team scores are required")
        if any(score < 0 for score in team_scores.values()):
            raise ValueError("DRL team scores must be non-negative")
        highest = max(team_scores.values())
        winners = sorted(name for name, score in team_scores.items() if score == highest)
        winner_text = ", ".join(winners)
        report = (
            f"{winner_text} recorded the highest verified DRL team score for Round "
            f"{round_number}: {highest:g} points."
        )
        article = NewsArticle(
            article_id, "classic", league_id, round_number,
            NewsCategory.TEAM_OF_ROUND, title, summary, report,
        )
        self._append(article)
        return article

    def publish_round_awards(
        self, *, article_id: str, league_id: str, round_number: int,
        awards_finalised: bool, title: str, summary: str, award_report: str,
    ) -> NewsArticle:
        if not awards_finalised:
            raise RuntimeError(
                "weekly awards must be published together after every assigned fixture is verified"
            )
        article = NewsArticle(
            article_id, "classic", league_id, round_number,
            NewsCategory.ROUND_AWARDS, title, summary, award_report,
        )
        self._append(article)
        return article

    def publish_tuesday_round_coverage(
        self, *, article_id: str, league_id: str, round_number: int,
        publication_date: date, round_schedule_verified: bool,
        official_team_lists_verified: bool, title: str, summary: str,
        matchup_and_team_list_report: str,
    ) -> NewsArticle:
        if publication_date.weekday() != 1:
            raise RuntimeError("weekly NRL matchup and team-list publication is scheduled for Tuesday")
        if not round_schedule_verified or not official_team_lists_verified:
            raise RuntimeError("Tuesday Classic coverage requires verified NRL matchups and official team lists")
        article = NewsArticle(
            article_id, "classic", league_id, round_number,
            NewsCategory.TEAM_LIST, title, summary, matchup_and_team_list_report,
        )
        self._append(article)
        return article

    def publish_verified_editorial(
        self, *, article_id: str, league_id: str, round_number: int,
        category: NewsCategory, title: str, summary: str, content: str,
        source_verified: bool, fixture_completed: bool = False,
        stats_verified: bool = False,
    ) -> NewsArticle:
        if category in {
            NewsCategory.MATCH_AWARDS, NewsCategory.ROUND_AWARDS,
            NewsCategory.TEAM_OF_ROUND,
        }:
            raise RuntimeError("use the dedicated finalised Classic award publication method")
        if category in {NewsCategory.MATCH_REPORT, NewsCategory.POST_MATCH_ANALYSIS}:
            if not fixture_completed or not stats_verified:
                raise RuntimeError("match reporting requires a completed fixture and verified statistics")
        if not source_verified:
            raise RuntimeError("Classic newsroom publication requires verified source material")
        article = NewsArticle(
            article_id, "classic", league_id, round_number,
            category, title, summary, content,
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
            if article.mode == "classic"
        )
