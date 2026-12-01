import unittest
from backend.dfm.sports.drl.draft.core.odds_engine.engine import OddsEngine
from backend.dfm.sports.drl.draft.core.odds_engine.models import MarketType,MarketSource
from backend.dfm.sports.drl.draft.core.awards_engine.engine import AwardsEngine
from backend.dfm.sports.drl.draft.core.awards_engine.models import PlayerCandidate,FixtureInput,AwardCategory
from backend.dfm.sports.drl.draft.core.newsroom.engine import NewsroomEngine
from backend.dfm.sports.drl.draft.core.newsroom.models import NewsArticle, NewsCategory
from backend.dfm.sports.drl.draft.core.integrations.newsroom_translator import DraftNewsTranslator
import asyncio
from backend.dfm.sports.drl.draft.core.ladder_engine.engine import LadderEngine
from backend.dfm.sports.drl.draft.core.ladder_engine.models import MatchResult
class MemoryNews:
    def __init__(self):self.items=[]
    def append_once(self,a):
        if any(x.article_id==a.article_id for x in self.items):return False
        self.items.append(a);return True
    def list_articles(self,league_id,limit=25):return tuple(a for a in self.items if a.league_id==league_id)[:limit]
class DraftEngineTests(unittest.TestCase):
    def setUp(self):self.source=MarketSource("verified-input","official_stats",True,"Verified fantasy competition data")
    def test_h2h_odds_are_mode_owned_and_normalised(self):
        result=OddsEngine().calculate_head_to_head(market_id="match-1",home_id="h",home_name="Home",home_projection=100,away_id="a",away_name="Away",away_projection=80,source=self.source)
        self.assertEqual(result.mode,"draft");self.assertAlmostEqual(sum(o.probability for o in result.outcomes),1.0);self.assertGreater(result.outcomes[0].probability,result.outcomes[1].probability)
    def test_mode_market_boundary(self):
        result=OddsEngine().calculate_ranked_market(market_type=MarketType.TEAM_OF_THE_WEEK,market_id="totw",projections={"p1":90,"p2":80},labels={"p1":"One","p2":"Two"},source=self.source);self.assertEqual(result.market_type,MarketType.TEAM_OF_THE_WEEK)
    def test_round_gating_and_expected_motr_motm_count(self):
        positions=["WFB","WFB","WFB","CTR","CTR","HLF","HLF","EDG","EDG","MID","MID","MID","HOK","HOK"];fixtures=[]
        for i in range(7):
            a=PlayerCandidate(f"p{i}a",f"Player {i}A",100-i,f"f{i}a",f"c{i}a",primary_position=positions[i*2],score_contributed=True)
            b=PlayerCandidate(f"p{i}b",f"Player {i}B",80-i,f"f{i}b",f"c{i}b",primary_position=positions[i*2+1],score_contributed=True)
            fixtures.append(FixtureInput(f"fixture-{i}",True,True,(a,b),{a.franchise_id:150,b.franchise_id:130}))
        fixtures[0]=FixtureInput("fixture-0",False,True,fixtures[0].candidates,fixtures[0].franchise_totals)
        with self.assertRaises(RuntimeError):AwardsEngine().finalise_round(1,tuple(fixtures))
        fixtures[0]=FixtureInput("fixture-0",True,True,fixtures[0].candidates,fixtures[0].franchise_totals)
        awards=AwardsEngine().finalise_round(1,tuple(fixtures))
        self.assertEqual(sum(a.category is AwardCategory.MOTR for a in awards),1)
        self.assertEqual(sum(a.category is AwardCategory.MOTM for a in awards),6)
        self.assertEqual(sum(a.category is AwardCategory.TOTW for a in awards),13)
    def test_round_awards_cannot_publish_early(self):
        engine=NewsroomEngine(MemoryNews())
        with self.assertRaises(RuntimeError):engine.publish_round_awards(article_id="a1",league_id="l1",round_number=1,awards_finalised=False,title="Awards",summary="Pending",award_report="")
        article=engine.publish_round_awards(article_id="a1",league_id="l1",round_number=1,awards_finalised=True,title="Awards",summary="Final",award_report="Final results")
        self.assertEqual(article.mode,"draft")
    def test_ladder_uses_supplied_competition_points_and_pf_pa(self):
        rows=LadderEngine().competition_ladder(("home","away"),(MatchResult("home","away",100,80,2,0),))
        self.assertEqual(rows[0].franchise_id,"home");self.assertEqual(rows[0].points_differential,20);self.assertEqual(rows[0].played,1)
    def test_draft_totw_positional_xiii_excludes_non_contributing_bench(self):
        engine=AwardsEngine();candidates=[]
        for pos,count in (("WFB",3),("CTR",2),("HLF",2),("EDG",2),("MID",3),("HOK",1)):
            for i in range(count):candidates.append(PlayerCandidate(f"{pos}{i}",f"{pos} Player {i}",90-i,f"f{pos}{i}",f"c{pos}{i}",primary_position=pos,score_contributed=True))
        candidates.append(PlayerCandidate("bench","Bench",999,"bench-f","bench-c",primary_position="WFB",score_contributed=False))
        selected=engine.select_positional_team(candidates,{})
        self.assertEqual(sum(len(v) for v in selected.values()),13)
        self.assertNotIn("bench",{c.player_id for group in selected.values() for c in group})


    def test_draft_match_report_can_publish_match_award_before_round_finalises(self):
        engine = NewsroomEngine(MemoryNews())
        article = engine.publish_match_report(
            article_id="draft-match-report-1", league_id="league-1", round_number=1,
            fixture_completed=True, stats_verified=True, title="DRL match report",
            summary="Final score verified", match_analysis="Franchise match analysis",
            motm_name="Player One", match_award_finalised=True,
        )
        self.assertIn("Man of the Match: Player One", article.content)


    def test_draft_award_candidate_requires_explicit_team_contribution_status(self):
        with self.assertRaisesRegex(ValueError, "score_contributed must explicitly state"):
            PlayerCandidate(
                "missing-status", "Missing Status", 50, "franchise", "coach",
                primary_position="WFB",
            )

    def test_draft_tuesday_coverage_requires_verified_drl_mapping(self):
        from datetime import date
        engine = NewsroomEngine(MemoryNews())
        with self.assertRaises(RuntimeError):
            engine.publish_tuesday_round_coverage(
                article_id="draft-tuesday-1", league_id="league-1", round_number=1,
                publication_date=date(2026, 4, 7), drl_fixtures_verified=True,
                drl_rosters_verified=True, nrl_matchups_verified=True,
                nrl_team_list_inputs_verified=False,
                title="DRL Round 1", summary="Team lists",
                matchup_and_team_list_report="Verified DRL matchup data",
            )
        article = engine.publish_tuesday_round_coverage(
            article_id="draft-tuesday-1", league_id="league-1", round_number=1,
            publication_date=date(2026, 4, 7), drl_fixtures_verified=True,
            drl_rosters_verified=True, nrl_matchups_verified=True,
            nrl_team_list_inputs_verified=True,
            title="DRL Round 1", summary="Team lists",
            matchup_and_team_list_report="Verified DRL matchup data",
        )
        self.assertEqual(article.category, NewsCategory.TEAM_LIST)

    def test_draft_motm_and_motr_only_consider_scores_contributed_to_team_total(self):
        positions = ["WFB", "WFB", "WFB", "CTR", "CTR", "HLF", "HLF",
                     "EDG", "EDG", "MID", "MID", "MID", "HOK", "HOK"]
        fixtures = []
        for i in range(7):
            candidates = []
            for slot in range(2):
                index = i * 2 + slot
                candidates.append(PlayerCandidate(
                    f"starter-{index}", f"Starter {index}", 42 - index,
                    f"franchise-{i}", f"coach-{i}",
                    primary_position=positions[index], score_contributed=True,
                ))
            if i == 0:
                candidates.append(PlayerCandidate(
                    "bench-102", "Bench 102", 102, "franchise-0", "coach-0",
                    primary_position="WFB", score_contributed=False,
                ))
                candidates.append(PlayerCandidate(
                    "emergency-103", "Emergency 103", 103, "franchise-0", "coach-0",
                    primary_position="WFB", score_contributed=False,
                ))
            fixtures.append(FixtureInput(
                f"fixture-{i}", True, True, tuple(candidates),
                {f"franchise-{i}": 84 if i == 0 else 100},
            ))
        awards = AwardsEngine().finalise_round(1, tuple(fixtures))
        self.assertNotIn("bench-102", {award.player_id for award in awards})
        self.assertNotIn("emergency-103", {award.player_id for award in awards})
        motr = [award for award in awards if award.category is AwardCategory.MOTR]
        self.assertEqual([award.player_id for award in motr], ["starter-0"])
        self.assertEqual(motr[0].base_score, 42)

    def test_draft_fixture_without_any_contributing_player_cannot_receive_motm(self):
        fixtures = []
        for i in range(7):
            contributed = i != 2
            candidate = PlayerCandidate(
                f"player-{i}", f"Player {i}", 60 - i, f"franchise-{i}",
                f"coach-{i}", primary_position="WFB", score_contributed=contributed,
            )
            fixtures.append(FixtureInput(
                f"fixture-{i}", True, True, (candidate,),
                {f"franchise-{i}": 100},
            ))
        with self.assertRaisesRegex(ValueError, "no eligible MOTM candidate"):
            AwardsEngine().finalise_round(1, tuple(fixtures))

    def test_draft_publication_rejects_nrl_team_names(self):
        with self.assertRaisesRegex(ValueError, "must not mention an NRL team"):
            NewsArticle(
                "draft-article-1", "draft", "league-1", 1,
                NewsCategory.INJURY, "Player injury", "Update",
                "The player was selected by the Brisbane Broncos.",
            )

    def test_draft_guard_allows_exact_drl_franchise_name_that_matches_an_nrl_alias(self):
        article = NewsArticle(
            "draft-franchise-name-1", "draft", "league-1", 1,
            NewsCategory.PLAYER_FORM, "Biripi Dolphins player update", "Verified",
            "The player is owned by Biripi Dolphins.",
            allowed_drl_franchise_names=("Biripi Dolphins",),
        )
        self.assertEqual(article.mode, "draft")

    def test_injury_translation_omits_source_nrl_team(self):
        result = asyncio.run(DraftNewsTranslator.translate_real_world_injury_to_draft(
            league_id="league-1", player_name="Test Player", player_id="player-1",
            injury_details="hamstring injury", real_world_team="Brisbane Broncos",
            franchise={
                "abbreviated_name": "RV",
                "primary_name": "River",
                "secondary_name": "Valley",
            },
        ))
        public_copy = " ".join((result["title"], result["summary"], result["content"]))
        self.assertNotIn("Brisbane Broncos", public_copy)
        self.assertIn("Test Player", public_copy)

    def test_nrl_team_lists_are_mapped_to_drl_fixture_and_roster_without_club_names(self):
        result = DraftNewsTranslator.translate_nrl_team_lists_to_drl(
            league_id="league-1",
            round_number=4,
            nrl_matchups=({
                "home_team_id": "nrl-team-1",
                "away_team_id": "nrl-team-2",
            },),
            drl_fixtures=({
                "fixture_id": "fixture-1",
                "home_franchise_id": "home",
                "home_franchise_name": "River Valley",
                "away_franchise_id": "away",
                "away_franchise_name": "Coastal United",
            },),
            franchise_rosters={
                "home": ({"player_id": "p1", "nrl_player_id": "nrl-p1", "nrl_team_id": "nrl-team-1", "player_name": "Player One", "primary_position": "WFB"},),
                "away": ({"player_id": "p2", "nrl_player_id": "nrl-p2", "nrl_team_id": "nrl-team-2", "player_name": "Player Two", "primary_position": "CTR"},),
            },
            verified_nrl_selections={
                "nrl-p1": {"availability": "named", "nrl_team_name": "Brisbane Broncos"},
            },
            nrl_matchups_verified=True,
            nrl_team_lists_verified=True,
            drl_fixtures_verified=True,
            ownership_verified=True,
        )
        self.assertEqual(result[0]["home_franchise_name"], "River Valley")
        self.assertTrue(result[0]["home_players"][0]["selected_in_real_world_team_list"])
        self.assertFalse(result[0]["away_players"][0]["selected_in_real_world_team_list"])
        self.assertNotIn("Brisbane Broncos", str(result))

if __name__=="__main__":unittest.main()
