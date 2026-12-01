"""DRL HQ newsroom publishing; independent of Classic and Draft league feeds."""
from typing import Mapping, Protocol, Sequence

from .models import DrlNewsArticle, DrlNewsCategory


class DrlHeadquartersNewsroomRepository(Protocol):
    def append_once(self, article: DrlNewsArticle) -> bool: ...
    def list_articles(self, limit: int = 25) -> tuple[DrlNewsArticle, ...]: ...


class DrlHeadquartersNewsroomEngine:
    def __init__(self, repository: DrlHeadquartersNewsroomRepository):
        self._repository = repository

    def publish_verified_update(
        self, *, article_id: str, title: str, summary: str, content: str,
        source_verified: bool, source_attribution: Sequence[str],
    ) -> DrlNewsArticle:
        if not source_verified or not source_attribution:
            raise RuntimeError("DRL HQ updates require verified and attributed source material")
        return self._append(DrlNewsArticle(
            article_id, DrlNewsCategory.DRL_UPDATE, title, summary, content,
            source_attribution=tuple(source_attribution),
        ))

    def publish_nrl_award(
        self, *, article_id: str, round_number: int, award_type: str,
        player_name: str, title: str, summary: str, content: str,
        result_verified: bool, source_attribution: Sequence[str],
        fixture_completed: bool = False, round_finalised: bool = False,
    ) -> DrlNewsArticle:
        if award_type not in {"match", "round"}:
            raise ValueError("NRL award type must be match or round")
        if not result_verified or not source_attribution:
            raise RuntimeError("NRL awards require verified results and source attribution")
        if award_type == "match" and not fixture_completed:
            raise RuntimeError("NRL Man of the Match requires a completed fixture")
        if award_type == "round" and not round_finalised:
            raise RuntimeError("NRL Man of the Round requires the full round to be finalised")
        category = (
            DrlNewsCategory.NRL_MAN_OF_THE_MATCH
            if award_type == "match" else DrlNewsCategory.NRL_MAN_OF_THE_ROUND
        )
        if not player_name.strip():
            raise ValueError("NRL award winner is required")
        award_content = content if player_name.casefold() in content.casefold() else f"{player_name}: {content}"
        return self._append(DrlNewsArticle(
            article_id, category, title, summary, award_content, round_number,
            tuple(source_attribution),
        ))

    def publish_highest_scoring_drl_team(
        self, *, article_id: str, round_number: int,
        team_scores: Mapping[str, float], round_finalised: bool,
        scores_verified: bool, source_attribution: Sequence[str],
    ) -> DrlNewsArticle:
        if not round_finalised or not scores_verified or not source_attribution:
            raise RuntimeError(
                "highest-scoring DRL team publication requires a finalised round, verified scores and attribution"
            )
        if not team_scores or any(not name.strip() for name in team_scores):
            raise ValueError("verified DRL team scores are required")
        if any(score < 0 for score in team_scores.values()):
            raise ValueError("DRL team scores must be non-negative")
        highest = max(team_scores.values())
        winners = sorted(name for name, score in team_scores.items() if score == highest)
        winner_text = ", ".join(winners)
        title = f"ROUND {round_number}: HIGHEST-SCORING DRL TEAM"
        summary = (
            f"{winner_text} finished on {highest:g} points."
            if len(winners) == 1 else
            f"{winner_text} share the highest team score of {highest:g} points."
        )
        content = (
            f"{winner_text} recorded the highest verified DRL team score for Round "
            f"{round_number}: {highest:g} points."
        )
        return self._append(DrlNewsArticle(
            article_id, DrlNewsCategory.HIGHEST_SCORING_DRL_TEAM,
            title, summary, content, round_number, tuple(source_attribution),
        ))

    def _append(self, article: DrlNewsArticle) -> DrlNewsArticle:
        if not self._repository.append_once(article):
            raise ValueError("DRL HQ article has already been published")
        return article

    def feed(self, limit: int = 25) -> tuple[DrlNewsArticle, ...]:
        if not 1 <= limit <= 100:
            raise ValueError("feed limit must be between 1 and 100")
        return tuple(self._repository.list_articles(limit)[:limit])
