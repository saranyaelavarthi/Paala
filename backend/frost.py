"""Frost risk score for one night.

The score is a sum of points (0-100) from four signals:
- night minimum temperature (most weight),
- cloud cover (clear skies let the ground lose heat fast),
- wind (calm air lets cold air settle on the crop),
- dew point (dry air cools faster; a dew point below 0 C means frost, not dew).

If the minimum temperature is above NO_FROST_ABOVE_C the score is 0, so the
other signals alone can never raise a warning on a warm night.

Thresholds were fixed before running the January 2023 replay. Do not change them
to make replay numbers look better.
"""
from dataclasses import dataclass

NO_FROST_ABOVE_C = 6.0

# (upper limit, points): the first limit the value is <= wins.
TEMP_POINTS = [(0.0, 50), (2.0, 40), (4.0, 25), (NO_FROST_ABOVE_C, 10)]
CLOUD_POINTS = [(20, 20), (50, 10)]   # cloud cover, %
WIND_POINTS = [(5.0, 15), (10.0, 8)]  # mean 10 m wind, km/h
DEW_POINTS = [(0.0, 15), (3.0, 8)]    # dew point, C

HIGH_AT = 70
MEDIUM_AT = 50


@dataclass(frozen=True)
class FrostScore:
    score: int
    level: str  # "low", "medium" or "high"

    @property
    def warn(self):
        return self.level != "low"


def _points(value, table):
    for limit, pts in table:
        if value <= limit:
            return pts
    return 0


def frost_score(min_temp_c, cloud_cover_pct, wind_kmh, dew_point_c):
    if min_temp_c > NO_FROST_ABOVE_C:
        return FrostScore(0, "low")
    score = (
        _points(min_temp_c, TEMP_POINTS)
        + _points(cloud_cover_pct, CLOUD_POINTS)
        + _points(wind_kmh, WIND_POINTS)
        + _points(dew_point_c, DEW_POINTS)
    )
    if score >= HIGH_AT:
        level = "high"
    elif score >= MEDIUM_AT:
        level = "medium"
    else:
        level = "low"
    return FrostScore(score, level)
