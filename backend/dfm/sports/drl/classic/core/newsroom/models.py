"""Mode-isolated Classic newsroom article records and publication categories."""
from dataclasses import dataclass
from enum import Enum


class NewsCategory(str, Enum):
    PREVIEW = "preview"
    MATCHUP = "matchup"
    TEAM_LIST = "team_list"
    MATCH_REPORT = "match_report"
    POST_MATCH_ANALYSIS = "post_match_analysis"
    ROUND_AWARDS = "round_awards"
    NRL_MATCH_AWARDS = "nrl_match_awards"
    NRL_ROUND_AWARDS = "nrl_round_awards"
    ODDS_UPDATE = "odds_update"
    INJURY = "injury"
    TRANSFER = "transfer"
    SUSPENSION = "suspension"
    RETIREMENT = "retirement"
    OFF_FIELD = "off_field"
    PLAYER_FORM = "player_form"
    FINALS_RACE = "finals_race"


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
        if self.mode != "classic":
            raise ValueError("article belongs to another competition mode")
        if not all(value.strip() for value in (
            self.article_id, self.league_id, self.title, self.summary, self.content
        )):
            raise ValueError("article identity and content are required")
