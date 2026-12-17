"""Tonight's weather from the Open-Meteo forecast API, summed up for the frost score.

"Tonight" is 18:00 today to 07:00 tomorrow, India time. Over those hours we take:
the lowest temperature, the mean cloud cover, the mean wind and the lowest dew point.
(The January 2023 replay used whole-day values, because that archive data is daily.)
"""
import json
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
IST = timezone(timedelta(hours=5, minutes=30))  # India has no daylight saving
HOURLY_VARS = ["temperature_2m", "cloud_cover", "wind_speed_10m", "dew_point_2m"]
NIGHT_START_HOUR = 18
NIGHT_END_HOUR = 7


def build_url(lat, lon, past_days=0):
    params = {
        "latitude": lat,
        "longitude": lon,
        "hourly": ",".join(HOURLY_VARS),
        "timezone": "Asia/Kolkata",
        "forecast_days": 2,
        "past_days": past_days,
    }
    return FORECAST_URL + "?" + urllib.parse.urlencode(params)


def fetch_hourly(lat, lon, past_days=0):
    with urllib.request.urlopen(build_url(lat, lon, past_days), timeout=20) as resp:
        return json.load(resp)


def night_window(evening_date):
    """Start and end (IST) of the night that begins on evening_date."""
    start = datetime(evening_date.year, evening_date.month, evening_date.day,
                     NIGHT_START_HOUR, tzinfo=IST)
    end = start + timedelta(days=1) - timedelta(hours=NIGHT_START_HOUR - NIGHT_END_HOUR)
    return start, end


def summarize_night(payload, evening_date):
    """Reduce hourly values to the four numbers the frost score needs."""
    start, end = night_window(evening_date)
    hourly = payload["hourly"]
    picked = {v: [] for v in HOURLY_VARS}
    for i, t in enumerate(hourly["time"]):
        ts = datetime.fromisoformat(t).replace(tzinfo=IST)
        if start <= ts <= end:
            for v in HOURLY_VARS:
                if hourly[v][i] is not None:
                    picked[v].append(hourly[v][i])
    if not all(picked.values()):
        raise ValueError(f"no forecast hours for the night of {evening_date}")
    return {
        "min_temp_c": min(picked["temperature_2m"]),
        "cloud_cover_pct": sum(picked["cloud_cover"]) / len(picked["cloud_cover"]),
        "wind_kmh": sum(picked["wind_speed_10m"]) / len(picked["wind_speed_10m"]),
        "dew_point_c": min(picked["dew_point_2m"]),
    }
