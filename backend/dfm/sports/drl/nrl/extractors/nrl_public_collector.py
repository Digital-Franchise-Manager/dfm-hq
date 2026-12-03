#!/usr/bin/env python3
"""Collect publicly accessible NRL match-centre pages from official season archives.

The collector follows links found in the supplied official season/round page.
It does not construct match URLs, call undocumented APIs, use browser cookies,
or bypass authentication. Requests are sequential and rate-limited.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import time
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Callable
from urllib.error import HTTPError, URLError
from urllib.parse import urldefrag, urljoin, urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener

from backend.dfm.sports.drl.nrl.extractor.match_centre import extract_q_data, parse_match_payload

OFFICIAL_HOSTS = {"nrl.com", "www.nrl.com"}
SEASON_PATH_RE = re.compile(r"^/draw/nrl-premiership/(\d{4})(?:/|$)", re.IGNORECASE)
SAFE_ID_RE = re.compile(r"[^A-Za-z0-9._-]+")


class _LinkParser(HTMLParser):
    """Collect ordinary anchor and canonical links from public HTML."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.links: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if tag.lower() == "a" and values.get("href"):
            self.links.append(str(values["href"]))
        elif tag.lower() == "link" and values.get("rel", "").lower() == "canonical" and values.get("href"):
            self.links.append(str(values["href"]))


def _season_from_url(url: str) -> str:
    parsed = urlparse(url)
    match = SEASON_PATH_RE.match(parsed.path)
    if parsed.scheme != "https" or (parsed.hostname or "").lower() not in OFFICIAL_HOSTS or not match:
        raise ValueError("Season URL must be an HTTPS NRL draw page under /draw/nrl-premiership/<season>/")
    return match.group(1)


def _safe_page_url(base_url: str, href: str, season: str) -> str | None:
    candidate, _fragment = urldefrag(urljoin(base_url, href.strip()))
    parsed = urlparse(candidate)
    match = SEASON_PATH_RE.match(parsed.path)
    if (
        parsed.scheme != "https"
        or (parsed.hostname or "").lower() not in OFFICIAL_HOSTS
        or not match
        or match.group(1) != season
    ):
        return None
    # Query strings are not needed for the public draw-page route and are omitted.
    return f"https://{parsed.hostname.lower()}{parsed.path}"


class _OfficialRedirectHandler(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        parsed = urlparse(newurl)
        if parsed.scheme != "https" or (parsed.hostname or "").lower() not in OFFICIAL_HOSTS:
            raise HTTPError(req.full_url, code, "refusing redirect outside official NRL HTTPS hosts", headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _fetch_public_page(url: str, timeout: float) -> tuple[bytes, str, str]:
    request = Request(
        url,
        headers={
            "User-Agent": "DFM-NRL-Historical-Collector/1.0 (public archive research)",
            "Accept": "text/html,application/xhtml+xml",
        },
        method="GET",
    )
    opener = build_opener(_OfficialRedirectHandler())
    with opener.open(request, timeout=timeout) as response:
        final_url = response.geturl()
        parsed = urlparse(final_url)
        if parsed.scheme != "https" or (parsed.hostname or "").lower() not in OFFICIAL_HOSTS:
            raise ValueError("NRL page redirected outside the official NRL HTTPS hosts")
        body = response.read(12 * 1024 * 1024 + 1)
        if len(body) > 12 * 1024 * 1024:
            raise ValueError("NRL page exceeded the 12 MiB safety limit")
        charset = response.headers.get_content_charset() or "utf-8"
        return body, final_url, charset


def _round_label(payload: dict[str, Any]) -> str:
    match = payload.get("match") or {}
    value = match.get("roundNumber")
    if value in (None, ""):
        value = match.get("roundTitle")
    if value in (None, ""):
        return "unknown"
    text = str(value).strip()
    if text.isdigit():
        return text
    found = re.search(r"(\d+)", text)
    return found.group(1) if found else SAFE_ID_RE.sub("_", text).strip("._") or "unknown"


class NrlPublicCollector:
    """Sequentially crawl only links exposed by official NRL draw pages."""

    def __init__(
        self,
        output_dir: Path,
        *,
        delay_seconds: float = 1.0,
        timeout_seconds: float = 25.0,
        max_pages_per_season: int = 1500,
        fetcher: Callable[[str, float], tuple[bytes, str, str]] | None = None,
        sleeper: Callable[[float], None] = time.sleep,
    ) -> None:
        if delay_seconds < 0:
            raise ValueError("delay_seconds cannot be negative")
        if timeout_seconds <= 0:
            raise ValueError("timeout_seconds must be positive")
        if max_pages_per_season < 1:
            raise ValueError("max_pages_per_season must be at least 1")
        self.output_dir = output_dir
        self.delay_seconds = delay_seconds
        self.timeout_seconds = timeout_seconds
        self.max_pages_per_season = max_pages_per_season
        self.fetcher = fetcher or _fetch_public_page
        self.sleeper = sleeper

    def collect(self, season_urls: list[str]) -> dict[str, Any]:
        self.output_dir.mkdir(parents=True, exist_ok=True)
        all_records: list[dict[str, Any]] = []
        all_errors: list[dict[str, str]] = []
        season_reports: list[dict[str, Any]] = []
        for season_url in season_urls:
            season = _season_from_url(season_url)
            report = self._collect_season(season, season_url)
            season_reports.append(report)
            all_records.extend(report["matches"])
            all_errors.extend(report["errors"])

        manifest = {
            "source": "public NRL.com draw and match-centre pages",
            "network_requests_performed": True,
            "collection_method": "sequential HTTPS GET of supplied season pages and same-season links discovered in their HTML",
            "credentials_or_cookies_used": False,
            "undocumented_api_calls": False,
            "generated_at_utc": datetime.now(timezone.utc).isoformat(),
            "seasons": season_reports,
            "matches": all_records,
            "errors": all_errors,
        }
        manifest_path = self.output_dir / "nrl_public_collection_manifest.json"
        manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        return {
            "seasons_requested": len(season_urls),
            "pages_visited": sum(item["pages_visited"] for item in season_reports),
            "matches_saved": sum(item["matches_saved"] for item in season_reports),
            "duplicate_match_ids": sum(item["duplicate_match_ids"] for item in season_reports),
            "errors": len(all_errors),
            "manifest": str(manifest_path),
            "output_directory": str(self.output_dir),
        }

    def _collect_season(self, season: str, start_url: str) -> dict[str, Any]:
        seed = _safe_page_url(start_url, start_url, season)
        if seed is None:
            raise ValueError(f"Invalid official NRL season URL: {start_url}")
        queue = [seed]
        queued = {seed}
        visited: set[str] = set()
        matches: list[dict[str, Any]] = []
        errors: list[dict[str, str]] = []
        visited_urls: list[str] = []
        seen_matches: dict[str, str] = {}
        pages_with_match_payload = 0
        duplicate_match_ids = 0

        while queue and len(visited) < self.max_pages_per_season:
            url = queue.pop(0)
            if url in visited:
                continue
            if visited and self.delay_seconds:
                self.sleeper(self.delay_seconds)
            visited.add(url)
            visited_urls.append(url)
            try:
                body, final_url, charset = self.fetcher(url, self.timeout_seconds)
                safe_final = _safe_page_url(url, final_url, season)
                if safe_final is None:
                    raise ValueError("Page redirected outside the requested NRL season archive")
                try:
                    page = body.decode(charset, errors="replace")
                except LookupError:
                    page = body.decode("utf-8", errors="replace")
                parser = _LinkParser()
                parser.feed(page)
                parser.close()
                for href in parser.links:
                    discovered = _safe_page_url(final_url, href, season)
                    if discovered and discovered not in queued and discovered not in visited:
                        queued.add(discovered)
                        queue.append(discovered)

                try:
                    payload = extract_q_data(page)
                except ValueError:
                    continue
                match = payload.get("match")
                if not isinstance(match, dict):
                    continue
                pages_with_match_payload += 1
                match_id = str(match.get("matchId") or "").strip()
                if not match_id:
                    errors.append({"season": season, "url": final_url, "error": "match payload missing match.matchId"})
                    continue
                safe_id = SAFE_ID_RE.sub("_", match_id).strip("._")
                if not safe_id:
                    errors.append({"season": season, "url": final_url, "error": "match ID cannot form a safe filename"})
                    continue
                parsed = parse_match_payload(payload, source_file=final_url)
                normalized = json.dumps(payload, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
                digest = hashlib.sha256(normalized.encode("utf-8")).hexdigest()
                if match_id in seen_matches:
                    duplicate_match_ids += 1
                    if seen_matches[match_id] != digest:
                        errors.append({"season": season, "url": final_url, "error": f"conflicting payload for match ID {match_id}"})
                    continue
                seen_matches[match_id] = digest
                payload_season = str((match.get("startTime") or "")[:4])
                if payload_season and payload_season != season:
                    errors.append({"season": season, "url": final_url, "error": f"payload season {payload_season} does not match requested season"})
                    seen_matches.pop(match_id, None)
                    continue
                round_label = _round_label(payload)
                target_dir = self.output_dir / season / f"round-{round_label}"
                target_dir.mkdir(parents=True, exist_ok=True)
                target = target_dir / f"{safe_id}.html"
                if target.exists():
                    existing_digest = hashlib.sha256(target.read_bytes()).hexdigest()
                    # Existing output is preserved; a separate payload digest is recorded for audit.
                    if existing_digest != hashlib.sha256(body).hexdigest():
                        errors.append({"season": season, "url": final_url, "error": f"output already exists with different page bytes for match ID {match_id}"})
                        continue
                else:
                    target.write_bytes(body)
                matches.append({
                    "season": season,
                    "round": round_label,
                    "match_id": match_id,
                    "home_team": parsed["summary"].get("home_team"),
                    "away_team": parsed["summary"].get("away_team"),
                    "home_score": parsed["summary"].get("home_score"),
                    "away_score": parsed["summary"].get("away_score"),
                    "match_url": final_url,
                    "output_file": target.relative_to(self.output_dir).as_posix(),
                    "payload_sha256": digest,
                    "page_sha256": hashlib.sha256(body).hexdigest(),
                    "validation_warning_count": len(parsed["validation_warnings"]),
                    "validation_warnings": parsed["validation_warnings"],
                    "status": "saved",
                })
            except (HTTPError, URLError, TimeoutError, OSError, ValueError) as exc:
                errors.append({"season": season, "url": url, "error": f"{type(exc).__name__}: {exc}"})

        if queue:
            errors.append({
                "season": season,
                "url": start_url,
                "error": f"page limit reached ({self.max_pages_per_season}); {len(queue)} discovered pages remain unvisited",
            })
        return {
            "season": season,
            "start_url": seed,
            "pages_visited": len(visited),
            "visited_urls": visited_urls,
            "pages_with_match_payload": pages_with_match_payload,
            "matches_saved": len(matches),
            "duplicate_match_ids": duplicate_match_ids,
            "matches": matches,
            "errors": errors,
        }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--season-url",
        action="append",
        required=True,
        help="Official NRL season draw URL; repeat once for each season to collect",
    )
    parser.add_argument("--output-dir", required=True, type=Path, help="Directory for saved match-centre HTML and manifest")
    parser.add_argument("--delay-seconds", type=float, default=1.0, help="Minimum pause between requests (default: 1.0)")
    parser.add_argument("--timeout-seconds", type=float, default=25.0, help="Per-page network timeout (default: 25)")
    parser.add_argument("--max-pages-per-season", type=int, default=1500, help="Safety cap for discovered pages in each season")
    args = parser.parse_args()
    try:
        result = NrlPublicCollector(
            args.output_dir,
            delay_seconds=args.delay_seconds,
            timeout_seconds=args.timeout_seconds,
            max_pages_per_season=args.max_pages_per_season,
        ).collect(args.season_url)
    except (OSError, ValueError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(result, indent=2))
    return 1 if result["errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
