#!/usr/bin/env python3
"""Batch-parse saved official NRL.com match-centre HTML files.

This first release is deliberately an offline parser: it does not guess match
URLs or call undocumented endpoints. Supply saved official match-centre
HTML files, then inspect the coverage and validation outputs before ingestion.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
from typing import Any

try:
    from .match_centre import PARSER_VERSION, parse_match_file, parse_match_payload, write_csv
except ImportError:  # Direct execution from the extractor directory.
    from match_centre import PARSER_VERSION, parse_match_file, parse_match_payload, write_csv


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_manifest(path: Path) -> dict[str, Any]:
    if not path.exists():
        return {"parser_version": PARSER_VERSION, "processed": {}}
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict) or not isinstance(value.get("processed", {}), dict):
        raise ValueError(f"Invalid extraction manifest: {path}")
    return value


def run_batch(input_dir: Path, output_dir: Path, *, resume: bool = True) -> dict[str, Any]:
    if not input_dir.is_dir():
        raise NotADirectoryError(input_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    raw_dir = output_dir / "raw"
    raw_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = output_dir / "extraction_manifest.json"
    manifest = load_manifest(manifest_path) if resume else {"parser_version": PARSER_VERSION, "processed": {}}
    if manifest.get("parser_version") != PARSER_VERSION:
        manifest = {"parser_version": PARSER_VERSION, "processed": {}}

    summaries: list[dict[str, Any]] = []
    players: list[dict[str, Any]] = []
    team_stats: list[dict[str, Any]] = []
    top_performers: list[dict[str, Any]] = []
    timeline: list[dict[str, Any]] = []
    warnings: list[dict[str, Any]] = []
    seen_match_ids: dict[str, str] = {}
    processed: dict[str, Any] = manifest["processed"]
    skipped = 0
    parsed_fresh = 0
    duplicates = 0
    failed = 0

    for source in sorted(input_dir.rglob("*.html")):
        relative = source.relative_to(input_dir).as_posix()
        source_hash = sha256_file(source)
        prior = processed.get(relative)
        unchanged = bool(
            resume and prior and prior.get("sha256") == source_hash
            and prior.get("parser_version") == PARSER_VERSION
        )
        try:
            if unchanged:
                prior_match_id = str(prior.get("match_id") or "")
                prior_raw_path = raw_dir / f"{prior_match_id}.json"
                if prior_raw_path.is_file():
                    try:
                        payload = json.loads(prior_raw_path.read_text(encoding="utf-8"))
                        result = parse_match_payload(payload, source_file=source.name)
                        skipped += 1
                    except (OSError, json.JSONDecodeError, ValueError):
                        result = parse_match_file(source)
                        parsed_fresh += 1
                else:
                    result = parse_match_file(source)
                    parsed_fresh += 1
            else:
                result = parse_match_file(source)
                parsed_fresh += 1
            summary = result["summary"]
            match_id = str(summary.get("match_id") or "").strip()
            if not match_id:
                raise ValueError("The match-centre payload does not contain match.matchId.")
            if not re.fullmatch(r"[A-Za-z0-9._-]+", match_id):
                raise ValueError("The match ID contains characters unsafe for an output filename.")
            payload_digest = hashlib.sha256(
                json.dumps(result["raw_payload"], sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
            ).hexdigest()
            if match_id in seen_match_ids:
                if seen_match_ids[match_id] != payload_digest:
                    raise ValueError(f"Conflicting source payloads contain duplicate match ID {match_id}.")
                duplicates += 1
                processed[relative] = {
                    "sha256": source_hash,
                    "parser_version": PARSER_VERSION,
                    "match_id": match_id,
                    "status": "duplicate_source",
                    "duplicate_of_match_id": match_id,
                }
                continue
            seen_match_ids[match_id] = payload_digest
            summaries.append(summary)
            players.extend(result["players"])
            team_stats.extend(result["team_stats"])
            top_performers.extend(result["top_performers"])
            timeline.extend(result["timeline"])
            warnings.extend({"match_id": match_id, "source_file": relative, "warning": item}
                            for item in result["validation_warnings"])
            raw_path = raw_dir / f"{match_id}.json"
            if not raw_path.exists() or not unchanged:
                raw_path.write_text(json.dumps(result["raw_payload"], ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            processed[relative] = {
                "sha256": source_hash,
                "parser_version": PARSER_VERSION,
                "match_id": match_id,
                "status": "parsed",
                "validation_warning_count": len(result["validation_warnings"]),
            }
        except Exception as error:  # Keep batch processing moving; record each failure.
            failed += 1
            processed[relative] = {
                "sha256": source_hash,
                "parser_version": PARSER_VERSION,
                "status": "failed",
                "error": f"{type(error).__name__}: {error}",
            }
            print(f"FAILED {relative}: {error}", file=sys.stderr)

    # Write a complete snapshot of this run's processed source set.
    write_csv(output_dir / "match_summary.csv", summaries)
    write_csv(output_dir / "player_match_stats.csv", players)
    write_csv(output_dir / "team_match_stats.csv", team_stats)
    write_csv(output_dir / "match_top_performers.csv", top_performers)
    write_csv(output_dir / "match_timeline.csv", timeline)
    write_csv(output_dir / "validation_warnings.csv", warnings)
    manifest["processed"] = processed
    manifest["last_run"] = {
        "input_directory": str(input_dir),
        "source_html_files_seen": len(list(input_dir.rglob("*.html"))),
        "matches_parsed_this_run": parsed_fresh,
        "matches_reused_from_checkpoint": skipped,
        "duplicate_source_files": duplicates,
        "matches_written_to_current_exports": len(summaries),
        "files_failed_this_run": failed,
        "unique_match_ids_written_to_current_exports": len(seen_match_ids),
        "player_match_rows_this_run": len(players),
        "top_performer_rows_this_run": len(top_performers),
        "parser_version": PARSER_VERSION,
        "database_write_performed": False,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return manifest["last_run"]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", required=True, type=Path,
                        help="Directory containing saved NRL.com match-centre .html files")
    parser.add_argument("--output-dir", required=True, type=Path,
                        help="Directory for CSV exports, raw JSON payloads and checkpoint manifest")
    parser.add_argument("--no-resume", action="store_true",
                        help="Ignore the previous checkpoint and parse all source files again")
    args = parser.parse_args()
    summary = run_batch(args.input_dir, args.output_dir, resume=not args.no_resume)
    print(json.dumps(summary, indent=2))
    return 1 if summary["files_failed_this_run"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
