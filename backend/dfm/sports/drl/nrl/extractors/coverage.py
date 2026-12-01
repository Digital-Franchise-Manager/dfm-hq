#!/usr/bin/env python3
"""Build auditable season/round coverage reports from NRL match exports.

Coverage is measured only against supplied source records. The tool does not
assume a season's match count or infer missing games from a guessed format.
An optional expected-fixtures CSV enables explicit missing-match reporting.
"""
from __future__ import annotations

import argparse
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any


def _read_csv(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def _season(row: dict[str, Any]) -> str:
    explicit = str(row.get("season") or row.get("season_year") or "").strip()
    if explicit:
        return explicit
    date = str(row.get("start_time") or row.get("date") or "")
    return date[:4] if len(date) >= 4 and date[:4].isdigit() else "unknown"


def _match_key(row: dict[str, Any]) -> str:
    return str(row.get("match_id") or row.get("id") or "").strip()


def build_coverage(summary_rows: list[dict[str, Any]], expected_rows: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    season_rounds: dict[str, set[str]] = defaultdict(set)
    season_matches: Counter[str] = Counter()
    round_matches: Counter[tuple[str, str]] = Counter()
    missing_identity: list[dict[str, str]] = []
    seen: set[str] = set()
    duplicate_ids: list[str] = []

    for row in summary_rows:
        season = _season(row)
        round_name = str(row.get("round_number") or row.get("round_title") or "unknown")
        match_id = _match_key(row)
        if not match_id:
            missing_identity.append({"season": season, "round": round_name, "reason": "missing_match_id"})
            continue
        if match_id in seen:
            duplicate_ids.append(match_id)
            continue
        seen.add(match_id)
        season_rounds[season].add(round_name)
        season_matches[season] += 1
        round_matches[(season, round_name)] += 1

    missing_expected: list[dict[str, str]] = []
    expected_by_season: Counter[str] = Counter()
    matched_expected_by_season: Counter[str] = Counter()
    expected_total = 0
    if expected_rows is not None:
        expected_seen: set[str] = set()
        for row in expected_rows:
            key = _match_key(row)
            if not key or key in expected_seen:
                continue
            expected_seen.add(key)
            season = _season(row)
            expected_total += 1
            expected_by_season[season] += 1
            if key in seen:
                matched_expected_by_season[season] += 1
            else:
                missing_expected.append({
                    "match_id": key, "season": season,
                    "round": str(row.get("round_number") or row.get("round_title") or "unknown"),
                    "home_team": str(row.get("home_team") or ""),
                    "away_team": str(row.get("away_team") or ""),
                    "reason": "expected_fixture_not_extracted",
                })

    seasons = []
    for season in sorted(set(season_matches) | set(expected_by_season)):
        actual = season_matches.get(season, 0)
        expected = expected_by_season.get(season, 0) if expected_rows is not None else None
        matched = matched_expected_by_season.get(season, 0) if expected_rows is not None else None
        seasons.append({
            "season": season, "matches_extracted": actual,
            "rounds_represented": len(season_rounds.get(season, set())),
            "expected_fixtures": expected,
            "matched_expected_fixtures": matched,
            "missing_expected_fixtures": expected - matched if expected is not None else None,
            "coverage_percent": round(matched / expected * 100, 2) if expected else None,
        })
    rounds = [{"season": season, "round": rnd, "matches_extracted": count}
              for (season, rnd), count in sorted(round_matches.items())]
    return {
        "coverage_basis": "supplied match-summary records; expected coverage only when an expected-fixtures CSV is supplied",
        "matches_extracted_unique": len(seen), "season_count": len(seasons), "round_count": len(rounds),
        "expected_fixture_count": expected_total if expected_rows is not None else None,
        "missing_expected_fixture_count": len(missing_expected) if expected_rows is not None else None,
        "duplicate_match_ids_in_summary": sorted(set(duplicate_ids)),
        "rows_missing_match_id": missing_identity, "seasons": seasons, "rounds": rounds,
        "missing_expected_fixtures": missing_expected,
    }


def write_reports(report: dict[str, Any], output_dir: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / "season_coverage.json").write_text(
        json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    for filename, rows in (
        ("season_coverage.csv", report["seasons"]),
        ("round_coverage.csv", report["rounds"]),
        ("missing_expected_fixtures.csv", report["missing_expected_fixtures"]),
    ):
        if not rows:
            (output_dir / filename).write_text("", encoding="utf-8")
            continue
        fields = list(dict.fromkeys(key for row in rows for key in row))
        with (output_dir / filename).open("w", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=fields)
            writer.writeheader()
            writer.writerows(rows)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--summary-csv", required=True, type=Path, help="match_summary.csv from the batch extractor")
    parser.add_argument("--expected-fixtures-csv", type=Path, help="Optional official fixture inventory CSV")
    parser.add_argument("--output-dir", required=True, type=Path, help="Coverage report output folder")
    args = parser.parse_args()
    summary = _read_csv(args.summary_csv)
    expected = _read_csv(args.expected_fixtures_csv) if args.expected_fixtures_csv else None
    report = build_coverage(summary, expected)
    write_reports(report, args.output_dir)
    keys = ("matches_extracted_unique", "season_count", "round_count",
            "expected_fixture_count", "missing_expected_fixture_count")
    print(json.dumps({key: report[key] for key in keys}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
