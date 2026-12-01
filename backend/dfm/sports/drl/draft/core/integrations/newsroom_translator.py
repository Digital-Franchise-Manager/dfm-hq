"""Translate verified real-world rugby league facts into Draft franchise context.

This adapter is deliberately pure: it does not fetch news or infer roster ownership.
The caller supplies verified facts and current league ownership. Real-world club
identity is used only as an input for research and is never emitted in Draft copy.
"""
from collections.abc import Mapping, Sequence
import re

from backend.dfm.sports.drl.draft.core.newsroom.models import contains_nrl_team_reference


class DraftNewsTranslator:
    @staticmethod
    async def translate_real_world_injury_to_draft(
        *, league_id: str, player_name: str, player_id: str,
        injury_details: str, real_world_team: str,
        franchise: Mapping[str, str] | None = None,
    ) -> dict[str, str]:
        if not all(value.strip() for value in (
            league_id, player_name, player_id, injury_details, real_world_team
        )):
            raise ValueError("league, player, injury and source-team details are required")
        if franchise:
            abbrev = franchise.get("abbreviated_name", "").strip()
            primary = franchise.get("primary_name", "").strip()
            secondary = franchise.get("secondary_name", "").strip()
            owner_text = " ".join(value for value in (primary, secondary) if value).strip()
            if not owner_text:
                owner_text = abbrev or "the owning franchise"
            headline = f"SQUAD UPDATE: {abbrev or owner_text}"
            ownership_status = "rostered"
        else:
            owner_text = "Unrestricted Free Agent market"
            headline = "WAIVER WIRE ALERT"
            ownership_status = "free_agent"

        title = f"{headline} — {player_name} ({injury_details})"
        summary = (
            f"{player_name}'s confirmed injury status affects {owner_text} "
            f"in the {league_id} Draft competition."
        )
        content = (
            f"Verified injury information confirms that {player_name} has suffered "
            f"{injury_details}. This affects the {league_id} Draft competition and "
            f"{owner_text}. The source-club identity is intentionally omitted from "
            "Draft publication."
        )
        public_copy = " ".join((title, summary, content))
        allowed_franchises = (owner_text,) if franchise else ()
        safe_public_copy = public_copy
        if owner_text:
            safe_public_copy = re.sub(re.escape(owner_text), " ", safe_public_copy, flags=re.I)
        if real_world_team.casefold() in safe_public_copy.casefold():
            raise ValueError("Draft translation leaked the source NRL team")
        if contains_nrl_team_reference(public_copy, allowed_franchises):
            raise ValueError("Draft translation contains a prohibited NRL team reference")
        return {
            "title": title,
            "summary": summary,
            "content": content,
            "ownership_status": ownership_status,
        }

    @staticmethod
    def translate_nrl_team_lists_to_drl(
        *,
        league_id: str,
        round_number: int,
        nrl_matchups: Sequence[Mapping[str, object]],
        drl_fixtures: Sequence[Mapping[str, object]],
        franchise_rosters: Mapping[str, Sequence[Mapping[str, object]]],
        verified_nrl_selections: Mapping[str, Mapping[str, object]],
        nrl_matchups_verified: bool,
        nrl_team_lists_verified: bool,
        drl_fixtures_verified: bool,
        ownership_verified: bool,
    ) -> tuple[dict[str, object], ...]:
        """Translate verified NRL selection status into DRL franchise lists.

        Weekly NRL matchups and team lists are used only to determine whether a
        player's real-world team is playing and whether the player was named.
        DRL fixture pairings and franchise ownership remain authoritative. No NRL
        club name is copied into the returned public records.
        """
        if not league_id.strip() or round_number < 1:
            raise ValueError("valid Draft league and round are required")
        if not (nrl_matchups_verified and nrl_team_lists_verified and drl_fixtures_verified and ownership_verified):
            raise RuntimeError("Draft matchup conversion requires verified NRL matchups, team lists, DRL fixtures and player ownership")
        playing_nrl_team_ids = {
            str(team_id).strip()
            for matchup in nrl_matchups
            for team_id in (matchup.get("home_team_id"), matchup.get("away_team_id"))
            if team_id is not None and str(team_id).strip()
        }
        if not playing_nrl_team_ids:
            raise ValueError("verified weekly NRL matchup team IDs are required")
        translated: list[dict[str, object]] = []
        for fixture in drl_fixtures:
            home_id = str(fixture.get("home_franchise_id", "")).strip()
            away_id = str(fixture.get("away_franchise_id", "")).strip()
            home_name = str(fixture.get("home_franchise_name", "")).strip()
            away_name = str(fixture.get("away_franchise_name", "")).strip()
            fixture_id = str(fixture.get("fixture_id", "")).strip()
            if not all((fixture_id, home_id, away_id, home_name, away_name)):
                raise ValueError("DRL fixture requires a fixture ID and verified home and away franchise identities")
            if home_id not in franchise_rosters or away_id not in franchise_rosters:
                raise ValueError("both DRL fixture franchises require verified roster records")

            def mapped_players(franchise_id: str) -> tuple[dict[str, object], ...]:
                result = []
                for player in franchise_rosters[franchise_id]:
                    player_id = str(player.get("player_id", "")).strip()
                    player_name = str(player.get("player_name", "")).strip()
                    if not player_id or not player_name:
                        raise ValueError("franchise roster entries require player identity")
                    nrl_player_id = str(player.get("nrl_player_id", "")).strip()
                    if not nrl_player_id:
                        raise ValueError("DRL roster player requires a verified NRL player identity crosswalk")
                    nrl_team_id = str(player.get("nrl_team_id", "")).strip()
                    if not nrl_team_id:
                        raise ValueError("DRL roster player requires a verified NRL team identity crosswalk")
                    team_is_playing = nrl_team_id in playing_nrl_team_ids
                    selection = verified_nrl_selections.get(nrl_player_id)
                    result.append({
                        "player_id": player_id,
                        "player_name": player_name,
                        "primary_position": str(player.get("primary_position", "")),
                        "secondary_position": str(player.get("secondary_position", "")),
                        "availability": (
                            str(selection.get("availability") or "named")
                            if selection else ("not_named" if team_is_playing else "bye")
                        ),
                        "nrl_team_is_playing_this_round": team_is_playing,
                        "selected_in_real_world_team_list": bool(selection),
                        "player_photo_url": str(player.get("verified_photo_url", "")),
                    })
                return tuple(result)

            translated.append({
                "league_id": league_id,
                "round_number": round_number,
                "fixture_id": fixture_id,
                "home_franchise_id": home_id,
                "home_franchise_name": home_name,
                "home_players": mapped_players(home_id),
                "away_franchise_id": away_id,
                "away_franchise_name": away_name,
                "away_players": mapped_players(away_id),
                "source_status": "verified_nrl_matchups_team_lists_drl_fixtures_rosters_and_player_identity_crosswalk",
            })
        return tuple(translated)
