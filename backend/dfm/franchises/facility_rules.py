"""Canonical starting-precinct rules for the DFM franchise simulation.

This module defines configuration only. It does not create database records,
charge a franchise account, or change existing franchise identity behaviour.
"""
from enum import StrEnum
from typing import Final


class DistrictClassification(StrEnum):
    CITY_CBD = "city_cbd"
    INNER_URBAN_SUBURBS = "inner_urban_suburbs"
    SUBURBAN = "suburban"
    COASTAL = "coastal"
    REGIONAL = "regional"
    OUTER_REGIONAL = "outer_regional"
    REMOTE_REGIONAL = "remote_regional"


BUS_DISTRICTS: Final[frozenset[DistrictClassification]] = frozenset({
    DistrictClassification.COASTAL,
    DistrictClassification.REGIONAL,
    DistrictClassification.OUTER_REGIONAL,
    DistrictClassification.REMOTE_REGIONAL,
})

# These are facility quantities, not construction dimensions or cost estimates.
STARTER_FACILITIES: Final[dict[str, int]] = {
    "clubhouse_with_joint_canteen": 1,
    "home_change_room": 1,
    "away_change_room": 1,
    "garage_sized_storage_shed": 1,
    "car_parking_spaces": 30,
    "rugby_league_field": 1,
    "small_level_floodlights": 4,
}

STARTING_ROSTER_FUND_AUD: Final[int] = 9_400_000


def receives_allocated_team_bus(
    district: DistrictClassification,
) -> bool:
    """Return whether the district receives the starter bus asset."""
    return district in BUS_DISTRICTS


def get_starting_facility_package() -> dict[str, int]:
    """Return a defensive copy so callers cannot mutate the canonical rules."""
    return dict(STARTER_FACILITIES)
