from datetime import date, datetime, timedelta
from urllib.parse import parse_qs, urlparse

import pytest

from backend.weather import IST, build_url, night_window, summarize_night


def hourly_payload(start, hours, temp, cloud=10, wind=3, dew=1):
    times = [(start + timedelta(hours=h)).strftime("%Y-%m-%dT%H:%M") for h in range(hours)]
    return {"hourly": {
        "time": times,
        "temperature_2m": [temp(h) for h in range(hours)],
        "cloud_cover": [cloud] * hours,
        "wind_speed_10m": [wind] * hours,
        "dew_point_2m": [dew] * hours,
    }}


def test_night_window_is_18_to_07_ist():
    s, e = night_window(date(2023, 1, 16))
    assert s == datetime(2023, 1, 16, 18, tzinfo=IST)
    assert e == datetime(2023, 1, 17, 7, tzinfo=IST)


def test_summary_only_uses_night_hours():
    # 48 hours from midnight; daytime hours are very cold so we notice if they leak in
    def temp(h):
        hour = h % 24
        return -20 if 8 <= hour <= 17 else 5 - (h == 30)  # 06:00 next day is the coldest night hour
    p = hourly_payload(datetime(2023, 1, 16), 48, temp)
    s = summarize_night(p, date(2023, 1, 16))
    assert s["min_temp_c"] == 4
    assert s["cloud_cover_pct"] == 10 and s["wind_kmh"] == 3 and s["dew_point_c"] == 1


def test_summary_raises_without_night_data():
    p = hourly_payload(datetime(2023, 1, 16), 12, lambda h: 5)  # 00:00-11:00 only
    with pytest.raises(ValueError):
        summarize_night(p, date(2023, 1, 16))


def test_build_url():
    q = parse_qs(urlparse(build_url(31.3, 75.6, past_days=1)).query)
    assert q["timezone"] == ["Asia/Kolkata"] and q["past_days"] == ["1"]
    assert "dew_point_2m" in q["hourly"][0]
