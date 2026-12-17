"""Download daily historical weather from the Open-Meteo archive API into CSV files.

Usage: python -m backend.fetch_weather [out_dir]
"""
import csv
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"

DISTRICTS = {
    "hanumangarh": (29.58, 74.32),
    "bharatpur": (27.22, 77.49),
    "jalandhar": (31.33, 75.58),
}

DAILY_VARS = [
    "temperature_2m_min",
    "cloud_cover_mean",
    "wind_speed_10m_max",
    "wind_speed_10m_mean",
    "dew_point_2m_mean",
    "dew_point_2m_min",
]

CSV_COLUMNS = ["date", "district", "lat", "lon"] + DAILY_VARS


def build_url(lat, lon, start, end):
    params = {
        "latitude": lat,
        "longitude": lon,
        "start_date": start,
        "end_date": end,
        "daily": ",".join(DAILY_VARS),
        "timezone": "Asia/Kolkata",
    }
    return ARCHIVE_URL + "?" + urllib.parse.urlencode(params)


def response_to_rows(district, payload):
    """Turn the API's column-wise 'daily' block into one dict per day."""
    daily = payload["daily"]
    rows = []
    for i, day in enumerate(daily["time"]):
        row = {
            "date": day,
            "district": district,
            "lat": payload["latitude"],
            "lon": payload["longitude"],
        }
        for var in DAILY_VARS:
            row[var] = daily[var][i]
        rows.append(row)
    return rows


def write_csv(path, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=CSV_COLUMNS)
        writer.writeheader()
        writer.writerows(rows)


def fetch(district, start, end):
    lat, lon = DISTRICTS[district]
    with urllib.request.urlopen(build_url(lat, lon, start, end), timeout=60) as resp:
        return json.load(resp)


def main(out_dir="data/jan2023", start="2023-01-01", end="2023-01-31"):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for district in DISTRICTS:
        rows = response_to_rows(district, fetch(district, start, end))
        write_csv(out / f"{district}.csv", rows)
        print(f"{district}: {len(rows)} days -> {out / (district + '.csv')}")


if __name__ == "__main__":
    main(*sys.argv[1:])
