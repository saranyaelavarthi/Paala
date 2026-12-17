import csv
from urllib.parse import parse_qs, urlparse

from backend.fetch_weather import CSV_COLUMNS, DAILY_VARS, build_url, response_to_rows, write_csv


def sample_payload():
    return {
        "latitude": 29.56,
        "longitude": 74.27,
        "daily": {
            "time": ["2023-01-01", "2023-01-02"],
            "temperature_2m_min": [6.5, 5.3],
            "cloud_cover_mean": [46, 2],
            "wind_speed_10m_max": [10.8, 9.1],
            "wind_speed_10m_mean": [6.9, 7.2],
            "dew_point_2m_mean": [7.0, 6.0],
            "dew_point_2m_min": [5.5, 4.2],
        },
    }


def test_build_url_asks_for_all_vars_in_ist():
    q = parse_qs(urlparse(build_url(29.58, 74.32, "2023-01-01", "2023-01-31")).query)
    assert q["daily"][0].split(",") == DAILY_VARS
    assert q["timezone"] == ["Asia/Kolkata"]
    assert q["start_date"] == ["2023-01-01"] and q["end_date"] == ["2023-01-31"]


def test_response_to_rows_one_row_per_day():
    rows = response_to_rows("hanumangarh", sample_payload())
    assert len(rows) == 2
    assert rows[1]["date"] == "2023-01-02"
    assert rows[1]["temperature_2m_min"] == 5.3
    assert rows[1]["cloud_cover_mean"] == 2
    assert rows[0]["district"] == "hanumangarh"


def test_write_csv_round_trip(tmp_path):
    path = tmp_path / "x.csv"
    write_csv(path, response_to_rows("bharatpur", sample_payload()))
    with open(path, encoding="utf-8") as f:
        reader = csv.DictReader(f)
        assert reader.fieldnames == CSV_COLUMNS
        assert [r["date"] for r in reader] == ["2023-01-01", "2023-01-02"]
