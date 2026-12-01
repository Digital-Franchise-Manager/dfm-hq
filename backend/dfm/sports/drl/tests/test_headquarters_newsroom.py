import unittest

from backend.dfm.sports.drl.core.newsroom.engine import DrlHeadquartersNewsroomEngine
from backend.dfm.sports.drl.core.newsroom.models import DrlNewsCategory


class MemoryHeadquartersNews:
    def __init__(self):
        self.items = []

    def append_once(self, article):
        if any(item.article_id == article.article_id for item in self.items):
            return False
        self.items.append(article)
        return True

    def list_articles(self, limit=25):
        return tuple(self.items[:limit])


class HeadquartersNewsroomTests(unittest.TestCase):
    def setUp(self):
        self.repository = MemoryHeadquartersNews()
        self.engine = DrlHeadquartersNewsroomEngine(self.repository)

    def test_drl_updates_require_verified_attributed_sources(self):
        with self.assertRaises(RuntimeError):
            self.engine.publish_verified_update(
                article_id="update-1", title="Update", summary="Summary",
                content="Content", source_verified=False, source_attribution=(),
            )

    def test_nrl_match_and_round_awards_have_distinct_categories(self):
        match = self.engine.publish_nrl_award(
            article_id="nrl-match-1", round_number=1, award_type="match",
            player_name="Player One", title="NRL Man of the Match",
            summary="Verified match award", content="Received the award.",
            result_verified=True, source_attribution=("official match report",), fixture_completed=True,
        )
        round_award = self.engine.publish_nrl_award(
            article_id="nrl-round-1", round_number=1, award_type="round",
            player_name="Player Two", title="NRL Man of the Round",
            summary="Verified round award", content="Player Two received the award.",
            result_verified=True, source_attribution=("official round report",), round_finalised=True,
        )
        self.assertEqual(match.category, DrlNewsCategory.NRL_MAN_OF_THE_MATCH)
        self.assertIn("Player One", match.content)
        self.assertEqual(round_award.category, DrlNewsCategory.NRL_MAN_OF_THE_ROUND)

    def test_highest_scoring_team_reports_ties_without_inventing_a_single_winner(self):
        article = self.engine.publish_highest_scoring_drl_team(
            article_id="team-round-1", round_number=1,
            team_scores={"River Valley": 840, "Coastal United": 840, "West City": 790},
            round_finalised=True, scores_verified=True,
            source_attribution=("finalised DRL round totals",),
        )
        self.assertEqual(article.category, DrlNewsCategory.HIGHEST_SCORING_DRL_TEAM)
        self.assertIn("Coastal United, River Valley", article.summary)
        self.assertIn("share", article.summary)

    def test_highest_scoring_team_waits_for_final_verified_round(self):
        with self.assertRaises(RuntimeError):
            self.engine.publish_highest_scoring_drl_team(
                article_id="team-round-2", round_number=2,
                team_scores={"River Valley": 840}, round_finalised=False,
                scores_verified=True, source_attribution=("round totals",),
            )

    def test_duplicate_hq_articles_are_rejected(self):
        kwargs = dict(
            article_id="update-2", title="Update", summary="Summary",
            content="Content", source_verified=True,
            source_attribution=("official announcement",),
        )
        self.engine.publish_verified_update(**kwargs)
        with self.assertRaises(ValueError):
            self.engine.publish_verified_update(**kwargs)


if __name__ == "__main__":
    unittest.main()
