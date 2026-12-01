from __future__ import annotations

import csv
import json
import tempfile
import unittest
from pathlib import Path

from backend.dfm.sports.drl.nrl.extractor.batch_extractor import run_batch
from backend.dfm.sports.drl.nrl.extractor.match_centre import extract_q_data, parse_match_html

FIXTURE = Path(__file__).parent / "fixtures" / "match_centre_sample.html"


class MatchCentreParserTests(unittest.TestCase):
    def test_extracts_q_data_and_preserves_match_player_team_and_timeline_data(self):
        html = FIXTURE.read_text(encoding="utf-8")
        result = parse_match_html(html, source_file=FIXTURE.name)

        self.assertEqual(result["summary"]["match_id"], "TEST-1998-001")
        self.assertEqual(result["summary"]["home_team"], "Home Team")
        self.assertEqual(result["summary"]["away_score"], 14)
        self.assertEqual(len(result["players"]), 2)
        home_player = result["players"][0]
        self.assertEqual(home_player["player_id"], 101)
        self.assertEqual(home_player["full_name"], "Test Player")
        self.assertEqual(home_player["position"], "Fullback")
        self.assertEqual(home_player["tries"], 1)
        self.assertEqual(home_player["fantasyPointsTotal"], 0)
        self.assertEqual(result["team_stats"][0]["home_value"], "48%")
        self.assertEqual(result["team_stats"][1]["home_value"], 0)
        self.assertEqual(result["timeline"][0]["player_name"], "Test Player")
        self.assertEqual(result["top_performers"][0]["home_player_name"], "Test Player")
        self.assertEqual(result["top_performers"][0]["away_total"], 20)
        self.assertEqual(result["validation_warnings"], [])

    def test_rejects_missing_or_invalid_q_data(self):
        with self.assertRaisesRegex(ValueError, "Could not find"):
            extract_q_data("<html><body>no match centre</body></html>")
        with self.assertRaisesRegex(ValueError, "not valid JSON"):
            extract_q_data('<div id="vue-match-centre" q-data="not-json"></div>')

    def test_batch_exports_rows_and_skips_unchanged_source_on_resume(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            input_dir = root / "input"
            output_dir = root / "output"
            input_dir.mkdir()
            (input_dir / "test.html").write_text(FIXTURE.read_text(encoding="utf-8"), encoding="utf-8")

            first = run_batch(input_dir, output_dir)
            self.assertEqual(first["matches_parsed_this_run"], 1)
            self.assertEqual(first["player_match_rows_this_run"], 2)
            with (output_dir / "player_match_stats.csv").open(encoding="utf-8", newline="") as handle:
                rows = list(csv.DictReader(handle))
            self.assertEqual(len(rows), 2)
            self.assertTrue((output_dir / "raw" / "TEST-1998-001.json").exists())
            self.assertTrue((output_dir / "match_top_performers.csv").exists())

            second = run_batch(input_dir, output_dir)
            self.assertEqual(second["matches_reused_from_checkpoint"], 1)
            self.assertEqual(second["matches_parsed_this_run"], 0)
            self.assertEqual(second["matches_written_to_current_exports"], 1)
            manifest = json.loads((output_dir / "extraction_manifest.json").read_text(encoding="utf-8"))
            self.assertEqual(manifest["processed"]["test.html"]["status"], "parsed")

    def test_identical_match_id_payload_is_not_double_counted(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            input_dir = root / "input"
            output_dir = root / "output"
            input_dir.mkdir()
            fixture = FIXTURE.read_text(encoding="utf-8")
            (input_dir / "a.html").write_text(fixture, encoding="utf-8")
            (input_dir / "b.html").write_text(fixture, encoding="utf-8")

            summary = run_batch(input_dir, output_dir)
            self.assertEqual(summary["matches_written_to_current_exports"], 1)
            self.assertEqual(summary["duplicate_source_files"], 1)
            with (output_dir / "player_match_stats.csv").open(encoding="utf-8", newline="") as handle:
                self.assertEqual(len(list(csv.DictReader(handle))), 2)


if __name__ == "__main__":
    unittest.main()
