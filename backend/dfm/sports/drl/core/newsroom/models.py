"""Platform-wide DRL HQ newsroom records, separate from mode-specific feeds."""
from dataclasses import dataclass
from enum import Enum


class DrlNewsCategory(str, Enum):
    DRL_UPDATE = "drl_update"
    NRL_NEWS = "nrl_news"
    NRL_MAN_OF_THE_MATCH = "nrl_man_of_the_match"
    NRL_MAN_OF_THE_ROUND = "nrl_man_of_the_round"
    HIGHEST_SCORING_DRL_TEAM = "highest_scoring_drl_team"


@dataclass(frozen=True, slots=True)
class DrlNewsArticle:
    article_id: str
    category: DrlNewsCategory
    title: str
    summary: str
    content: str
    round_number: int | None = None
    source_attribution: tuple[str, ...] = ()
    published: bool = True

    def __post_init__(self):
        if not all(value.strip() for value in (
            self.article_id, self.title, self.summary, self.content
        )):
            raise ValueError("DRL HQ article identity and content are required")
        if self.round_number is not None and self.round_number < 1:
            raise ValueError("round number must be positive")
        if any(not source.strip() for source in self.source_attribution):
            raise ValueError("source attribution entries must not be blank")
