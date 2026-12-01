from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from backend.dfm.sports.drl.nrl.extractors.coverage import build_coverage, write_reports


class CoverageTests(unittest.TestCase):
    def test_actual_coverage_does_not_invent_expected_totals(self):
        report = build_coverage([
            {"match_id": "m1", "start_time": "1998-03-01", "round_number": "1"},
            {"match_id": "m2", "start_time": "1998-03-08", "round_number": "2"},
        ])
        self.assertEqual(report["matches_extracted_unique"], 2)
        self.assertEqual(report["season_count"], 1)
        self.assertIsNone(report["seasons"][0]["expected_fixtures"])
        self.assertIsNone(report["seasons"][0]["coverage_percent"])

    def test_expected_fixture_comparison_lists_missing_match_ids(self):
        actual = [{"match_id": "m1", "start_time": "1998-03-01", "round_number": "1"}]
        expected = [
            {"match_id": "m1", "season": "1998", "round_number": "1"},
            {"match_id": "m2", "season": "1998", "round_number": "1", "home_team": "A", "away_team": "B"},
        ]
        report = build_coverage(actual, expected)
        self.assertEqual(report["expected_fixture_count"], 2)
        self.assertEqual(report["missing_expected_fixture_count"], 1)
        self.assertEqual(report["missing_expected_fixtures"][0]["match_id"], "m2")
        self.assertEqual(report["seasons"][0]["coverage_percent"], 50.0)

    def test_extra_extracted_matches_do_not_inflate_expected_coverage(self):
        actual = [
            {"match_id": "m1", "start_time": "1998-03-01", "round_number": "1"},
            {"match_id": "unlisted", "start_time": "1998-03-02", "round_number": "1"},
        ]
        expected = [
            {"match_id": "m1", "season": "1998", "round_number": "1"},
            {"match_id": "m2", "season": "1998", "round_number": "1"},
        ]
        report = build_coverage(actual, expected)
        self.assertEqual(report["seasons"][0]["matches_extracted"], 2)
        self.assertEqual(report["seasons"][0]["matched_expected_fixtures"], 1)
        self.assertEqual(report["seasons"][0]["coverage_percent"], 50.0)

    def test_writes_report_files(self):
        report = build_coverage([{"match_id": "m1", "start_time": "2026-03-01", "round_number": 1}])
        with tempfile.TemporaryDirectory() as temp:
            out = Path(temp)
            write_reports(report, out)
            for name in ("season_coverage.json", "season_coverage.csv", "round_coverage.csv", "missing_expected_fixtures.csv"):
                self.assertTrue((out / name).exists())


if __name__ == "__main__":
    unittest.main()
