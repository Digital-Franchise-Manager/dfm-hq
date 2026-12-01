#!/usr/bin/env python3
"""Discover official NRL match-centre payloads from saved HAR files.

Offline only: reads HAR 1.2 response bodies supplied by the operator. It never
requests URLs, calls private APIs, or bypasses access controls.
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import html
import json
import re
import sys
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from backend.dfm.sports.drl.nrl.extractor.match_centre import extract_q_data, parse_match_html

OFFICIAL_HOSTS = {"nrl.com", "www.nrl.com"}
MATCH_PATH_RE = re.compile(r"/(?:draw|match-centre|matchcentre)/", re.IGNORECASE)
SAFE_ID_RE = re.compile(r"[^A-Za-z0-9._-]+")


def _decode_response(entry: dict[str, Any]) -> tuple[str, str]:
    content = (entry.get("response") or {}).get("content") or {}
    body = content.get("text")
    if not isinstance(body, str) or not body:
        raise ValueError("HAR entry has no embedded response content")
    if content.get("encoding") == "base64":
        try:
            raw = base64.b64decode(body, validate=True)
            charset = re.search(r"charset=([\w.-]+)", str(content.get("mimeType") or ""), re.I)
            try:
                body = raw.decode(charset.group(1) if charset else "utf-8")
            except (LookupError, UnicodeDecodeError):
                body = raw.decode("utf-8", errors="replace")
        except (ValueError, base64.binascii.Error) as exc:
            raise ValueError("HAR response body is marked base64 but cannot be decoded") from exc
    return body, str(content.get("mimeType") or "")


def _payload_from_body(body: str) -> dict[str, Any] | None:
    try:
        return extract_q_data(body)
    except ValueError:
        pass
    try:
        value = json.loads(body)
    except (json.JSONDecodeError, TypeError):
        return None
    if isinstance(value, dict) and isinstance(value.get("match"), dict):
        return value
    if isinstance(value, dict):
        for candidate in value.values():
            if isinstance(candidate, dict) and isinstance(candidate.get("match"), dict):
                return candidate
    return None


def _render_payload_html(payload: dict[str, Any]) -> str:
    encoded = html.escape(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), quote=True)
    return f'<!doctype html><html><body><div id="vue-match-centre" q-data="{encoded}"></div></body></html>'


def _season_and_round(payload: dict[str, Any]) -> tuple[str, str]:
    match = payload.get("match") or {}
    start = str(match.get("startTime") or "")
    season = start[:4] if re.match(r"^\d{4}", start) else "unknown"
    round_value = match.get("roundNumber")
    if round_value is None:
        round_value = match.get("roundTitle")
    return season, str(round_value) if round_value not in (None, "") else "unknown"


def _official_url(url: str) -> bool:
    parsed = urlparse(url)
    return (parsed.hostname or "").lower() in OFFICIAL_HOSTS and bool(MATCH_PATH_RE.search(parsed.path))


def discover_har_file(har_path: Path, output_dir: Path) -> dict[str, Any]:
    """Extract parseable official match-centre responses from one HAR file."""
    har = json.loads(har_path.read_text(encoding="utf-8"))
    entries = (har.get("log") or {}).get("entries") if isinstance(har, dict) else None
    if not isinstance(entries, list):
        raise ValueError(f"{har_path}: not a valid HAR 1.2 file (log.entries missing)")
    output_dir.mkdir(parents=True, exist_ok=True)
    records: list[dict[str, Any]] = []
    errors: list[dict[str, str]] = []
    seen: dict[str, str] = {}
    candidates = 0

    for index, entry in enumerate(entries):
        if not isinstance(entry, dict):
            continue
        url = str(((entry.get("request") or {}).get("url")) or "")
        if not _official_url(url):
            continue
        candidates += 1
        try:
            body, mime = _decode_response(entry)
            payload = _payload_from_body(body)
            if payload is None:
                raise ValueError("official match-centre response contains no recognised match payload")
            match = payload.get("match") or {}
            match_id = str(match.get("matchId") or "").strip()
            if not match_id:
                raise ValueError("match payload is missing match.matchId")
            safe_id = SAFE_ID_RE.sub("_", match_id).strip("._")
            if not safe_id:
                raise ValueError("match ID cannot be converted to a safe filename")
            normalized = json.dumps(payload, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
            digest = hashlib.sha256(normalized.encode("utf-8")).hexdigest()
            if match_id in seen:
                if seen[match_id] != digest:
                    raise ValueError(f"conflicting payloads share match ID {match_id}")
                records.append({"match_id": match_id, "url": url, "status": "duplicate_identical", "source_har": har_path.name})
                continue
            rendered = body if "vue-match-centre" in body else _render_payload_html(payload)
            parsed = parse_match_html(rendered, source_file=f"{har_path.name}#entry-{index}")
            season, round_label = _season_and_round(payload)
            round_slug = SAFE_ID_RE.sub("_", round_label).strip("._") or "unknown"
            target_dir = output_dir / season / f"round-{round_slug}"
            target_dir.mkdir(parents=True, exist_ok=True)
            target = target_dir / f"{safe_id}.html"
            if target.exists():
                try:
                    existing = _payload_from_body(target.read_text(encoding="utf-8"))
                    existing_digest = hashlib.sha256(json.dumps(
                        existing, sort_keys=True, ensure_ascii=False, separators=(",", ":")
                    ).encode("utf-8")).hexdigest() if existing is not None else None
                except OSError:
                    existing_digest = None
                if existing_digest != digest:
                    raise ValueError(f"conflicting payload already exists for match ID {match_id}")
                records.append({"match_id": match_id, "url": url, "status": "duplicate_identical", "source_har": har_path.name})
                seen[match_id] = digest
                continue
            target.write_text(rendered, encoding="utf-8")
            seen[match_id] = digest
            records.append({
                "match_id": match_id, "season": season, "round": round_label,
                "home_team": parsed["summary"].get("home_team"),
                "away_team": parsed["summary"].get("away_team"),
                "match_url": url, "source_har": har_path.name, "source_entry_index": index,
                "mime_type": mime, "output_file": target.relative_to(output_dir).as_posix(),
                "status": "extracted", "payload_sha256": digest,
                "validation_warning_count": len(parsed["validation_warnings"]),
            })
        except Exception as exc:
            errors.append({"har_file": har_path.name, "entry_index": str(index), "url": url,
                           "error": f"{type(exc).__name__}: {exc}"})
    return {
        "har_file": har_path.name, "entries_total": len(entries),
        "official_match_centre_candidates": candidates,
        "matches_extracted": sum(r.get("status") == "extracted" for r in records),
        "identical_duplicates": sum(r.get("status") == "duplicate_identical" for r in records),
        "entry_failures": len(errors), "records": records, "errors": errors,
    }


def discover_har_directory(input_dir: Path, output_dir: Path) -> dict[str, Any]:
    if not input_dir.is_dir():
        raise NotADirectoryError(input_dir)
    har_files = sorted(input_dir.rglob("*.har"))
    records: list[dict[str, Any]] = []
    errors: list[dict[str, str]] = []
    per_file: list[dict[str, Any]] = []
    seen: dict[str, str] = {}
    for har_path in har_files:
        result = discover_har_file(har_path, output_dir)
        per_file.append({k: v for k, v in result.items() if k not in {"records", "errors"}})
        for record in result["records"]:
            if record.get("status") == "extracted":
                mid, digest = record["match_id"], record["payload_sha256"]
                if mid in seen:
                    if seen[mid] != digest:
                        errors.append({"har_file": har_path.name, "entry_index": str(record.get("source_entry_index")),
                                       "url": record.get("match_url", ""), "error": f"conflicting match ID across HAR files: {mid}"})
                    else:
                        record["status"] = "duplicate_identical_across_har_files"
                else:
                    seen[mid] = digest
            records.append(record)
        errors.extend(result["errors"])
    output_dir.mkdir(parents=True, exist_ok=True)
    manifest = {
        "source_type": "HAR 1.2 saved by operator", "network_requests_performed": False,
        "har_files_seen": len(har_files), "unique_match_ids_extracted": len(seen),
        "records": records, "errors": errors, "per_har_file": per_file,
    }
    (output_dir / "har_discovery_manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    return {"har_files_seen": len(har_files), "unique_match_ids_extracted": len(seen),
            "entry_errors": len(errors), "output_directory": str(output_dir),
            "manifest": str(output_dir / "har_discovery_manifest.json")}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", required=True, type=Path, help="Folder containing saved .har files")
    parser.add_argument("--output-dir", required=True, type=Path, help="Folder for extracted HTML and manifest")
    args = parser.parse_args()
    result = discover_har_directory(args.input_dir, args.output_dir)
    print(json.dumps(result, indent=2))
    return 1 if result["entry_errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
