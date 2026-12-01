#!/usr/bin/env python3
"""Parse official NRL.com match-centre HTML saved by the operator.

The parser uses only the Python standard library. It reads the public
#vue-match-centre[q-data] JSON payload and does not call undocumented
endpoints, access authenticated resources, or write to JARVIS.
"""
from __future__ import annotations

import csv
import json
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

PARSER_VERSION = "1.0.0"
SIDES = ("homeTeam", "awayTeam")


class _MatchCentreDataParser(HTMLParser):
    """Locate the q-data attribute without requiring BeautifulSoup."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.q_data: str | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if self.q_data is not None:
            return
        values = dict(attrs)
        if values.get("id") == "vue-match-centre" and values.get("q-data") is not None:
            self.q_data = values["q-data"]

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)


def extract_q_data(html_text: str) -> dict[str, Any]:
    """Extract and decode the JSON payload from #vue-match-centre[q-data]."""
    parser = _MatchCentreDataParser()
    parser.feed(html_text)
    parser.close()
    if parser.q_data is None:
        raise ValueError("Could not find #vue-match-centre with a q-data attribute.")
    try:
        payload = json.loads(parser.q_data)
    except json.JSONDecodeError as exc:
        raise ValueError("The NRL match-centre q-data attribute is not valid JSON.") from exc
    if not isinstance(payload, dict):
        raise ValueError("The NRL match-centre q-data payload must be a JSON object.")
    return payload


def _team(match: dict[str, Any], side: str) -> dict[str, Any]:
    value = match.get(side)
    return value if isinstance(value, dict) else {}


def flatten_team_stats(
    stats_obj: dict[str, Any], match_id: str, home_id: Any, away_id: Any
) -> list[dict[str, Any]]:
    """Flatten official home/away team-stat groups into rows."""
    rows: list[dict[str, Any]] = []
    for group in stats_obj.get("groups", []) or []:
        if not isinstance(group, dict):
            continue
        group_title = group.get("title", "")
        for stat in group.get("stats", []) or []:
            if not isinstance(stat, dict):
                continue
            home_val = stat.get("homeValue")
            away_val = stat.get("awayValue")
            if not isinstance(home_val, dict):
                home_val = {} if home_val is None else {"value": home_val}
            if not isinstance(away_val, dict):
                away_val = {} if away_val is None else {"value": away_val}
            rows.append({
                "match_id": match_id,
                "stat_group": group_title,
                "stat_title": stat.get("title", ""),
                "stat_type": stat.get("type", ""),
                "key_stat_order": stat.get("keyStatOrder"),
                "home_team_id": home_id,
                "home_value": home_val.get("value"),
                "home_is_leader": home_val.get("isLeader"),
                "away_team_id": away_id,
                "away_value": away_val.get("value"),
                "away_is_leader": away_val.get("isLeader"),
            })
    return rows


def build_player_lookup(match_obj: dict[str, Any]) -> dict[Any, dict[str, Any]]:
    """Map official player IDs to roster metadata for both teams."""
    lookup: dict[Any, dict[str, Any]] = {}
    for side in SIDES:
        team = _team(match_obj, side)
        for player in team.get("players", []) or []:
            if not isinstance(player, dict):
                continue
            pid = player.get("playerId")
            if pid is None:
                continue
            lookup[pid] = {
                "side": side,
                "team_id": team.get("teamId"),
                "team_name": team.get("name"),
                "player_id": pid,
                "first_name": player.get("firstName", ""),
                "last_name": player.get("lastName", ""),
                "full_name": f"{player.get('firstName', '')} {player.get('lastName', '')}".strip(),
                "position": player.get("position", ""),
                "number": player.get("number"),
                "is_on_field": player.get("isOnField"),
            }
    return lookup


def extract_player_stats(
    match_obj: dict[str, Any], player_lookup: dict[Any, dict[str, Any]]
) -> list[dict[str, Any]]:
    """Join individual match statistics to the official match roster."""
    match_id = match_obj.get("matchId", "")
    players_root = ((match_obj.get("stats") or {}).get("players") or {})
    rows: list[dict[str, Any]] = []
    for side in SIDES:
        team = _team(match_obj, side)
        team_id = team.get("teamId")
        team_name = team.get("name")
        for stat_entry in players_root.get(side, []) or []:
            if not isinstance(stat_entry, dict):
                continue
            pid = stat_entry.get("playerId")
            info = player_lookup.get(pid, {})
            row = {
                "match_id": match_id,
                "side": side,
                "team_id": team_id,
                "team_name": team_name,
                "player_id": pid,
                "full_name": info.get("full_name", ""),
                "position": info.get("position", ""),
                "number": info.get("number"),
                "roster_match": bool(info),
            }
            row.update({key: value for key, value in stat_entry.items() if key != "playerId"})
            rows.append(row)
    return rows


def extract_top_performers(match_obj: dict[str, Any], player_lookup: dict[Any, dict[str, Any]]) -> list[dict[str, Any]]:
    """Extract official match-centre top-performer callouts."""
    stats = match_obj.get("stats") or {}
    rows: list[dict[str, Any]] = []
    for item in stats.get("topPerformers", []) or []:
        if not isinstance(item, dict):
            continue
        home_id = item.get("homePlayerId")
        away_id = item.get("awayPlayerId")
        rows.append({
            "match_id": match_obj.get("matchId", ""),
            "stat_title": item.get("title", ""),
            "home_player_id": home_id,
            "home_player_name": player_lookup.get(home_id, {}).get("full_name", ""),
            "home_total": item.get("homeTotal"),
            "away_player_id": away_id,
            "away_player_name": player_lookup.get(away_id, {}).get("full_name", ""),
            "away_total": item.get("awayTotal"),
        })
    return rows


def extract_timeline(
    data: dict[str, Any], player_lookup: dict[Any, dict[str, Any]]
) -> list[dict[str, Any]]:
    """Extract match timeline events, enriching them with roster names."""
    match = data.get("match") or {}
    match_id = match.get("matchId", "")
    events = data.get("timeline")
    if events is None:
        events = match.get("timeline", [])
    rows: list[dict[str, Any]] = []
    for index, event in enumerate(events or []):
        if not isinstance(event, dict):
            continue
        pid = event.get("playerId")
        player = player_lookup.get(pid, {})
        rows.append({
            "match_id": match_id,
            "event_index": index,
            "title": event.get("title", ""),
            "type": event.get("type", ""),
            "game_seconds": event.get("gameSeconds"),
            "team_id": event.get("teamId"),
            "player_id": pid,
            "player_name": player.get("full_name", ""),
            "home_score": event.get("homeScore"),
            "away_score": event.get("awayScore"),
        })
    return rows


def build_match_summary(data: dict[str, Any], source_file: str) -> dict[str, Any]:
    match = data.get("match") or {}
    home = _team(match, "homeTeam")
    away = _team(match, "awayTeam")
    return {
        "match_id": match.get("matchId"),
        "round_number": match.get("roundNumber"),
        "round_title": match.get("roundTitle"),
        "start_time": match.get("startTime"),
        "match_state": match.get("matchState"),
        "venue": match.get("venue"),
        "venue_city": match.get("venueCity"),
        "attendance": match.get("attendance"),
        "competition": match.get("competition"),
        "home_team_id": home.get("teamId"),
        "home_team": home.get("name"),
        "home_score": home.get("score"),
        "away_team_id": away.get("teamId"),
        "away_team": away.get("name"),
        "away_score": away.get("score"),
        "match_url": match.get("url", ""),
        "source_provider": "nrl.com",
        "source_file": source_file,
        "parser_version": PARSER_VERSION,
    }


def validate_match_payload(
    data: dict[str, Any],
    player_rows: list[dict[str, Any]],
) -> list[str]:
    """Return integrity warnings without inventing or repairing source values."""
    match = data.get("match") or {}
    warnings: list[str] = []
    if not match.get("matchId"):
        warnings.append("missing_match_id")
    for side in SIDES:
        team = _team(match, side)
        if not team.get("teamId"):
            warnings.append(f"missing_{side}_team_id")
        if not team.get("name"):
            warnings.append(f"missing_{side}_team_name")
        roster = team.get("players", []) or []
        roster_ids = [p.get("playerId") for p in roster if isinstance(p, dict) and p.get("playerId") is not None]
        if len(roster_ids) != len(set(roster_ids)):
            warnings.append(f"duplicate_{side}_roster_player_id")
        stat_ids = [
            row.get("player_id") for row in player_rows
            if row.get("side") == side and row.get("player_id") is not None
        ]
        if len(stat_ids) != len(set(stat_ids)):
            warnings.append(f"duplicate_{side}_player_stat_id")
        if len(roster_ids) != len(stat_ids):
            warnings.append(f"{side}_roster_stat_count_mismatch:{len(roster_ids)}:{len(stat_ids)}")
        if any(pid not in set(roster_ids) for pid in stat_ids):
            warnings.append(f"{side}_player_stat_not_in_roster")
    return warnings


def parse_match_payload(data: dict[str, Any], source_file: str = "<memory>") -> dict[str, Any]:
    """Normalize a decoded q-data payload into match-level export datasets."""
    match = data.get("match") or {}
    if not isinstance(match, dict):
        raise ValueError("The q-data payload does not contain a valid match object.")
    lookup = build_player_lookup(match)
    player_rows = extract_player_stats(match, lookup)
    summary = build_match_summary(data, source_file)
    return {
        "summary": summary,
        "players": player_rows,
        "team_stats": flatten_team_stats(
            match.get("stats") or {},
            match_id=str(match.get("matchId", "")),
            home_id=_team(match, "homeTeam").get("teamId"),
            away_id=_team(match, "awayTeam").get("teamId"),
        ),
        "top_performers": extract_top_performers(match, lookup),
        "timeline": extract_timeline(data, lookup),
        "validation_warnings": validate_match_payload(data, player_rows),
        "raw_payload": data,
    }


def parse_match_html(html_text: str, source_file: str = "<memory>") -> dict[str, Any]:
    """Parse one saved NRL match-centre page into normalized export datasets."""
    return parse_match_payload(extract_q_data(html_text), source_file=source_file)


def write_csv(path: Path, rows: list[dict[str, Any]]) -> None:
    """Write rows using the union of encountered keys; preserve nulls as blanks."""
    if not rows:
        path.write_text("", encoding="utf-8")
        return
    fieldnames = list(dict.fromkeys(key for row in rows for key in row))
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def parse_match_file(html_path: Path) -> dict[str, Any]:
    return parse_match_html(html_path.read_text(encoding="utf-8"), source_file=html_path.name)
