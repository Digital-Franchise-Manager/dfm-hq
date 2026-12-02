"""Mode-isolated Draft newsroom article records and publication categories."""
from dataclasses import InitVar, dataclass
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
    "Brisbane Broncos", "Broncos", "Canberra Raiders", "Raiders",
    "Canterbury-Bankstown Bulldogs", "Canterbury Bulldogs", "Bulldogs",
    "Cronulla-Sutherland Sharks", "Cronulla Sharks", "Sharks", "The Dolphins",
    "Dolphins", "Gold Coast Titans", "Titans", "Manly Warringah Sea Eagles",
    "Manly Sea Eagles", "Sea Eagles", "Melbourne Storm", "Storm",
    "Newcastle Knights", "Knights", "Parramatta Eels", "Eels",
    "Penrith Panthers", "Panthers", "South Sydney Rabbitohs", "Rabbitohs",
    "St George Illawarra Dragons", "St George Dragons", "Dragons",
    "Sydney Roosters", "Roosters", "Wests Tigers", "Tigers",
    "North Queensland Cowboys", "Cowboys", "New Zealand Warriors", "Warriors",
)


def contains_nrl_team_reference(
    value: str, allowed_franchise_names: tuple[str, ...] = (),
) -> bool:
    """Return True when public copy names an NRL club, excluding exact DRL franchise names."""
    safe_copy = value
    for franchise_name in sorted(allowed_franchise_names, key=len, reverse=True):
        if franchise_name.strip():
            safe_copy = re.sub(re.escape(franchise_name), " ", safe_copy, flags=re.I)
    for name in sorted(_NRL_CLUB_REFERENCES, key=len, reverse=True):
        if re.search(r"(?<![A-Za-z0-9])" + re.escape(name) + r"(?![A-Za-z0-9])", safe_copy, re.I):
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
    allowed_drl_franchise_names: InitVar[tuple[str, ...]] = ()

    def __post_init__(self, allowed_drl_franchise_names: tuple[str, ...]):
        if self.mode != "draft":
            raise ValueError("article belongs to another competition mode")
        if not all(value.strip() for value in (
            self.article_id, self.league_id, self.title, self.summary, self.content
        )):
            raise ValueError("article identity and content are required")
        public_copy = " ".join((self.title, self.summary, self.content))
        if contains_nrl_team_reference(public_copy, allowed_drl_franchise_names):
            raise ValueError("Draft public copy must not mention an NRL team")
