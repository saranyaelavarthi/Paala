import pytest

from backend.frost import frost_score


def test_cold_clear_calm_dry_night_is_high():
    s = frost_score(min_temp_c=-1, cloud_cover_pct=0, wind_kmh=2, dew_point_c=-3)
    assert s.score == 100
    assert s.level == "high" and s.warn


def test_warm_night_is_zero_even_if_clear_and_calm():
    s = frost_score(min_temp_c=8, cloud_cover_pct=0, wind_kmh=0, dew_point_c=-5)
    assert s.score == 0 and not s.warn


def test_cold_but_cloudy_and_windy_is_low():
    # 25 (temp 3 C) + 0 + 0 + 0
    s = frost_score(min_temp_c=3, cloud_cover_pct=90, wind_kmh=20, dew_point_c=5)
    assert s.score == 25 and s.level == "low"


def test_medium_band():
    # 25 (3 C) + 20 (clear) + 15 (calm) + 0 (dew 5 C) = 60
    s = frost_score(min_temp_c=3, cloud_cover_pct=10, wind_kmh=4, dew_point_c=5)
    assert s.score == 60 and s.level == "medium" and s.warn


@pytest.mark.parametrize(
    "tmin,points",
    [(0.0, 50), (0.1, 40), (2.0, 40), (2.1, 25), (4.0, 25), (6.0, 10)],
)
def test_temperature_boundaries_are_inclusive(tmin, points):
    # cloudy, windy, humid: only temperature points count
    assert frost_score(tmin, 100, 30, 10).score == points


def test_level_boundaries():
    # 40 + 20 + 8 + 0 = 68 -> medium; 40 + 20 + 15 + 0 = 75 -> high
    assert frost_score(1, 0, 8, 10).level == "medium"
    assert frost_score(1, 0, 3, 10).level == "high"
    # 25 + 10 + 8 + 0 = 43 -> low
    assert frost_score(3, 40, 8, 10).level == "low"
