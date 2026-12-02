import unittest

from backend.dfm.franchises.facility_rules import (
    BUS_DISTRICTS,
    DistrictClassification,
    STARTING_ROSTER_FUND_AUD,
    get_starting_facility_package,
    receives_allocated_team_bus,
)


class StarterFacilityRulesTests(unittest.TestCase):
    def test_all_districts_have_a_defined_bus_allocation(self):
        self.assertEqual(len(DistrictClassification), 7)
        for district in DistrictClassification:
            self.assertEqual(
                receives_allocated_team_bus(district),
                district in BUS_DISTRICTS,
            )

    def test_bus_is_allocated_only_to_coastal_and_regional_districts(self):
        expected = {
            DistrictClassification.COASTAL,
            DistrictClassification.REGIONAL,
            DistrictClassification.OUTER_REGIONAL,
            DistrictClassification.REMOTE_REGIONAL,
        }
        self.assertEqual(BUS_DISTRICTS, expected)

    def test_starting_package_has_thirty_spaces_and_four_lights(self):
        package = get_starting_facility_package()
        self.assertEqual(package["car_parking_spaces"], 30)
        self.assertEqual(package["small_level_floodlights"], 4)
        self.assertEqual(package["home_change_room"], 1)
        self.assertEqual(package["away_change_room"], 1)

    def test_package_is_returned_as_a_defensive_copy(self):
        package = get_starting_facility_package()
        package["car_parking_spaces"] = 999
        self.assertEqual(get_starting_facility_package()["car_parking_spaces"], 30)

    def test_roster_fund_is_the_defined_seasonal_allocation(self):
        self.assertEqual(STARTING_ROSTER_FUND_AUD, 9_400_000)


if __name__ == "__main__":
    unittest.main()
