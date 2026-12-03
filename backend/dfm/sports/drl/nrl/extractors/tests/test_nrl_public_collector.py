from __future__ import annotations

import html
import json
import tempfile
import unittest
from pathlib import Path

from backend.dfm.sports.drl.nrl.extractors.nrl_public_collector import NrlPublicCollector


PAYLOAD = {
    "match": {
        "matchId": "NRL-1998-001",
        "roundNumber": 1,
        "roundTitle": "Round 1",
        "startTime": "1998-03-14T19:30:00+11:00",
        "matchState": "FullTime",
        "venue": "WIN Stadium",
        "venueCity": "Wollongong",
        "homeTeam": {
            "teamId": 1, "name": "Steelers", "score": 10,
            "players": [{"playerId": 101, "firstName": "Player", "lastName": "One", "position": "Fullback", "number": 1}],
        },
        "awayTeam": {
            "teamId": 2, "name": "Storm", "score": 6,
            "players": [{"playerId": 202, "firstName": "Player", "lastName": "Two", "position": "Fullback", "number": 1}],
        },
        "stats": {
            "players": {"homeTeam": [], "awayTeam": []},
            "groups": [],
            "topPerformers": [],
        },
    }
}


def match_page(payload: dict) -> str:
    encoded = html.escape(json.dumps(payload, separators=(",", ":")), quote=True)
    return f'<html><body><div id="vue-match-centre" q-data="{encoded}"></div></body></html>'


class NrlPublicCollectorTests(unittest.TestCase):
    def test_follows_official_season_and_round_links_and_saves_match_page(self):
        season_url = "https://www.nrl.com/draw/nrl-premiership/1998/"
        round_url = "https://www.nrl.com/draw/nrl-premiership/1998/round-1/"
        match_url = round_url + "steelers-v-storm/"
        pages = {
            season_url: f'<a href="{round_url}">Round 1</a><a href="https://example.com/steal">external</a>',
            round_url: f'<a href="{match_url}">Steelers v Storm</a>',
            match_url: match_page(PAYLOAD),
        }
        calls: list[str] = []

        def fetcher(url: str, timeout: float):
            calls.append(url)
            return pages[url].encode(), url, "utf-8"

        with tempfile.TemporaryDirectory() as temp:
            collector = NrlPublicCollector(
                Path(temp), delay_seconds=0, fetcher=fetcher, sleeper=lambda _delay: None
            )
            result = collector.collect([season_url])
            saved = Path(temp) / "1998" / "round-1" / "NRL-1998-001.html"
            manifest = json.loads((Path(temp) / "nrl_public_collection_manifest.json").read_text())
            # Assert while the TemporaryDirectory still exists; it is removed on exit.
            self.assertTrue(saved.exists())

        self.assertEqual(calls, [season_url, round_url, match_url])
        self.assertEqual(result["pages_visited"], 3)
        self.assertEqual(result["matches_saved"], 1)
        self.assertEqual(manifest["matches"][0]["home_team"], "Steelers")
        self.assertEqual(manifest["matches"][0]["away_team"], "Storm")
        self.assertTrue(manifest["network_requests_performed"])
        self.assertFalse(manifest["credentials_or_cookies_used"])
        self.assertFalse(manifest["undocumented_api_calls"])

    def test_rejects_non_official_or_cross_season_seed_urls(self):
        with tempfile.TemporaryDirectory() as temp:
            collector = NrlPublicCollector(Path(temp), delay_seconds=0)
            with self.assertRaisesRegex(ValueError, "HTTPS NRL draw page"):
                collector.collect(["https://example.com/draw/nrl-premiership/1998/"])
            with self.assertRaisesRegex(ValueError, "HTTPS NRL draw page"):
                collector.collect(["https://www.nrl.com/match-centre/1998/"])

    def test_does_not_follow_external_links(self):
        season_url = "https://www.nrl.com/draw/nrl-premiership/1998/"
        pages = {season_url: '<a href="https://example.com/round-1/">external</a>'}
        calls: list[str] = []

        def fetcher(url: str, timeout: float):
            calls.append(url)
            return pages[url].encode(), url, "utf-8"

        with tempfile.TemporaryDirectory() as temp:
            result = NrlPublicCollector(
                Path(temp), delay_seconds=0, fetcher=fetcher, sleeper=lambda _delay: None
            ).collect([season_url])

        self.assertEqual(calls, [season_url])
        self.assertEqual(result["pages_visited"], 1)
        self.assertEqual(result["matches_saved"], 0)


if __name__ == "__main__":
    unittest.main()
