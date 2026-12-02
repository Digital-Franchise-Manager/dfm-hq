"""DRAFT award selection, round finalisation and coach ownership credits."""
from __future__ import annotations

from collections import defaultdict
from dataclasses import replace
from typing import Iterable, Mapping

from .models import AwardCategory, PlayerCandidate, FixtureInput, AwardRecord, CoachCredit
from backend.dfm.sports.drl.core.player_positions import POSITIONAL_XIII as POSITIONS

POINTS = {
    AwardCategory.MOTM: 2,
    AwardCategory.MOTR: 3,
    AwardCategory.TOTW: 1,
}


class AwardsEngine:
    mode = "draft"

    def _best(
        self, candidates: Iterable[PlayerCandidate],
        totals: Mapping[str, float], require_one_player: bool = False,
    ) -> list[PlayerCandidate]:
        # Draft awards are restricted to players whose points actually counted
        # toward their owning franchise's final team total. A bench/emergency
        # player with a larger individual score is still ineligible when omitted.
        pool = [candidate for candidate in candidates if candidate.score_contributed]
        if not pool:
            return []
        score = max(candidate.base_score for candidate in pool)
        tied = [candidate for candidate in pool if candidate.base_score == score]
        groups = defaultdict(list)
        for candidate in tied:
            groups[candidate.player_id].append(candidate)
        if require_one_player and len(groups) > 1:
            raise RuntimeError(
                "distinct players are tied for the single MOTR award; explicit competition tie resolution is required"
            )
        winners = []
        for owners in groups.values():
            winners.extend(owners)
        return winners

    @staticmethod
    def _record(category, round_no, candidate, points, position=None):
        return AwardRecord(
            f"draft:{round_no}:{category.value}:{candidate.player_id}:{candidate.franchise_id}",
            category, round_no, candidate.player_id, candidate.player_name,
            candidate.franchise_id, candidate.coach_id, candidate.base_score,
            points, position, points == 0,
        )

    def finalise_round(
        self, round_number: int, fixtures: tuple[FixtureInput, ...]
    ) -> tuple[AwardRecord, ...]:
        if round_number < 1 or not fixtures or len({f.fixture_id for f in fixtures}) != len(fixtures):
            raise ValueError("valid round and unique fixtures required")
        if any(not fixture.completed or not fixture.stats_verified for fixture in fixtures):
            raise RuntimeError("round stays open until every assigned fixture is complete and verified")
        candidates = [candidate for fixture in fixtures for candidate in fixture.candidates]
        eligible = [candidate for candidate in candidates if candidate.score_contributed]
        if not eligible:
            raise ValueError("no eligible player contributed to a Draft franchise team total")
        round_totals = defaultdict(float)
        for fixture in fixtures:
            for franchise_id, score in fixture.franchise_totals.items():
                round_totals[franchise_id] += score
        motr = self._best(eligible, round_totals, True)
        if not motr:
            raise ValueError("no eligible MOTR candidate")
        records = [
            self._record(AwardCategory.MOTR, round_number, candidate, POINTS[AwardCategory.MOTR])
            for candidate in motr
        ]
        motr_ids = {candidate.player_id for candidate in motr}
        # The MOTR fixture has no separate MOTM: seven fixtures yield one MOTR
        # plus six MOTM awards. A fixture without an eligible contributor fails.
        for fixture in fixtures:
            if any(candidate.player_id in motr_ids for candidate in fixture.candidates):
                continue
            winners = self._best(fixture.candidates, fixture.franchise_totals)
            if not winners:
                raise ValueError(
                    f"fixture {fixture.fixture_id} has no eligible MOTM candidate whose score contributed"
                )
            records.extend(
                self._record(AwardCategory.MOTM, round_number, candidate, POINTS[AwardCategory.MOTM])
                for candidate in winners
            )
        records.extend(self._team_of_week(round_number, eligible, round_totals))
        highest = {}
        for award in records:
            highest[award.player_id] = max(highest.get(award.player_id, 0), award.points)
        winning_category = {}
        for award in records:
            if award.points == highest[award.player_id] and award.points > 0:
                winning_category.setdefault(award.player_id, award.category)
        return tuple(
            replace(
                award,
                points=(
                    award.points
                    if award.category == winning_category.get(award.player_id) else 0
                ),
                achievement_only=(
                    award.category != winning_category.get(award.player_id) or award.points == 0
                ),
            )
            for award in records
        )

    def coach_credits(self, awards: Iterable[AwardRecord]) -> tuple[CoachCredit, ...]:
        return tuple(
            CoachCredit(a.coach_id, a.franchise_id, a.player_id, a.category, a.round_number, a.points)
            for a in awards if a.points > 0
        )

    def player_points(self, awards: Iterable[AwardRecord]) -> dict[str, int]:
        events = {}
        for award in awards:
            key = (award.round_number, award.category, award.player_id)
            events[key] = max(events.get(key, 0), award.points)
        totals = defaultdict(int)
        for (_, _, player_id), points in events.items():
            totals[player_id] += points
        return dict(totals)

    def coach_points(self, credits: Iterable[CoachCredit]) -> dict[str, int]:
        totals = defaultdict(int)
        for credit in credits:
            totals[credit.coach_id] += credit.points
        return dict(totals)

    def select_player_of_year(self, awards: Iterable[AwardRecord]) -> tuple[str, ...]:
        totals = self.player_points(awards)
        if not totals:
            return ()
        best = max(totals.values())
        return tuple(sorted(player_id for player_id, points in totals.items() if points == best))

    def select_coach_of_year(self, credits: Iterable[CoachCredit]) -> tuple[str, ...]:
        totals = self.coach_points(credits)
        if not totals:
            return ()
        best = max(totals.values())
        return tuple(sorted(coach_id for coach_id, points in totals.items() if points == best))

    def record_play_of_the_week(self, round_number: int, candidate: PlayerCandidate) -> AwardRecord:
        return self._record(AwardCategory.PLAY_OF_THE_WEEK, round_number, candidate, 0)

    def _team_of_week(self, round_no, candidates, franchise_totals):
        selected = self.select_positional_team(candidates, franchise_totals, require_contribution=True)
        missing = {
            position: slots - len(selected[position])
            for position, slots in POSITIONS if len(selected[position]) < slots
        }
        if missing:
            raise RuntimeError(f"cannot finalise Team of the Week; missing eligible positions: {missing}")
        return [
            self._record(AwardCategory.TOTW, round_no, candidate, POINTS[AwardCategory.TOTW], position)
            for position, group in selected.items() for candidate in group
        ]

    def select_positional_team(
        self, candidates: Iterable[PlayerCandidate],
        franchise_totals: Mapping[str, float], require_contribution: bool = True,
    ):
        pool = [
            candidate for candidate in candidates
            if candidate.score_contributed or not require_contribution
        ]
        used = set()
        result = {position: [] for position, _ in POSITIONS}
        for position, slots in POSITIONS:
            group = [
                candidate for candidate in pool
                if candidate.primary_position == position and candidate.player_id not in used
            ]
            picks = self._rank(group, slots, franchise_totals)
            result[position].extend(picks)
            used.update(candidate.player_id for candidate in picks)
        for position, slots in POSITIONS:
            left = slots - len(result[position])
            if left > 0:
                group = [
                    candidate for candidate in pool
                    if position in candidate.secondary_positions
                    and candidate.primary_position != position
                    and candidate.player_id not in used
                ]
                picks = self._rank(group, left, franchise_totals)
                result[position].extend(picks)
                used.update(candidate.player_id for candidate in picks)
        return {key: tuple(value) for key, value in result.items()}

    @staticmethod
    def _rank(candidates, slots, franchise_totals):
        if slots <= 0 or not candidates:
            return []
        ordered = sorted(
            candidates,
            key=lambda candidate: (
                candidate.base_score,
                franchise_totals.get(candidate.franchise_id, 0),
                candidate.nrl_team_points,
            ),
            reverse=True,
        )
        if len(ordered) <= slots:
            return ordered
        cutoff = ordered[slots - 1]
        key = (
            cutoff.base_score,
            franchise_totals.get(cutoff.franchise_id, 0),
            cutoff.nrl_team_points,
        )
        return [
            candidate for candidate in ordered
            if (
                candidate.base_score,
                franchise_totals.get(candidate.franchise_id, 0),
                candidate.nrl_team_points,
            ) >= key
        ]

    def select_team_of_year(self, candidates, franchise_season_totals):
        # Team of Year uses cumulative award scores, not weekly team contribution.
        return self.select_positional_team(
            candidates, franchise_season_totals, require_contribution=False
        )
