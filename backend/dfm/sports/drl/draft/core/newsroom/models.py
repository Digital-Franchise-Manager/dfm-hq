"""Mode-isolated Draft newsroom article records and publication categories."""
from dataclasses import dataclass
from enum import Enum
import re


class NewsCategory(str, Enum):
    PREVIEW = "preview"
    MATCHUP = "matchup"
    TEAM_LIST = "team_list"
    MATCH_REPORT = "match_report"
    POST_MATCH_ANALYSIS = "post_match_analysis"
    ROUND_AWARDS = "round_awards"
    ODDS_UPDATE = "odds_update"
    INJURY = "injury"
    TRANSFER = "transfer"
    SUSPENSION = "suspension"
    RETIREMENT = "retirement"
    OFF_FIELD = "off_field"
    PLAYER_FORM = "player_form"
    FINALS_RACE = "finals_race"


# Full official NRL club names and distinctive aliases are blocked from Draft
# public copy. A DRL franchise name is allowed only when it is not an NRL club
# identifier; source-club context must remain internal to the translator.
_NRL_CLUB_REFERENCES = (
    "Brisbane Broncos", "Canberra Raiders", "Canterbury-Bankstown Bulldogs",
    "Canterbury Bulldogs", "Cronulla-Sutherland Sharks", "Cronulla Sharks",
    "The Dolphins", "Gold Coast Titans", "Manly Warringah Sea Eagles",
    "Manly Sea Eagles", "Melbourne Storm", "Newcastle Knights",
    "Parramatta Eels", "Penrith Panthers", "South Sydney Rabbitohs",
    "St George Illawarra Dragons", "St George Dragons", "Sydney Roosters",
    "Wests Tigers", "North Queensland Cowboys", "New Zealand Warriors",
)


def contains_nrl_team_reference(value: str) -> bool:
    """Return True when public copy names a current NRL club."""
    for name in _NRL_CLUB_REFERENCES:
        if re.search(r"(?<![A-Za-z0-9])" + re.escape(name) + r"(?![A-Za-z0-9])", value, re.I):
            return True
    return False


@dataclass(frozen=True, slots=True)
class NewsArticle:
    article_id: str
    mode: str
    league_id: str
    round_number: int
    category: NewsCategory
    title: str
    summary: str
    content: str
    published: bool = True

    def __post_init__(self):
        if self.mode != "draft":
            raise ValueError("article belongs to another competition mode")
        if not all(value.strip() for value in (
            self.article_id, self.league_id, self.title, self.summary, self.content
        )):
            raise ValueError("article identity and content are required")
        public_copy = " ".join((self.title, self.summary, self.content))
        if contains_nrl_team_reference(public_copy):
            raise ValueError("Draft public copy must not mention an NRL team")
