from datetime import date

import pytest

from replay import TRUTH_LABEL, compare, format_report, load_windows, main, run, score_days

WEATHER_HEADER = "date,district,temperature_2m_min,cloud_cover_mean,wind_speed_10m_mean,dew_point_2m_min\n"
TRUTH_HEADER = "district,crop,start,end,evidence,source_url\n"


def day(d, tmin, cloud=0, wind=2, dew=-2):
    return {"date": d, "district": "x", "temperature_2m_min": str(tmin),
            "cloud_cover_mean": str(cloud), "wind_speed_10m_mean": str(wind),
            "dew_point_2m_min": str(dew)}


WINDOW = {"start": date(2023, 1, 16), "end": date(2023, 1, 18), "crop": "potato",
          "evidence": "test", "source_url": "u"}


def test_compare_splits_three_ways():
    scored = score_days([
        day("2023-01-15", -1),                      # warn, before window
        day("2023-01-16", -1),                      # warn, in window
        day("2023-01-17", 1, cloud=100, wind=30, dew=10),  # no warn, in window
        day("2023-01-18", 10),                      # no warn, in window (window end inclusive)
        day("2023-01-19", 10),                      # quiet, outside: not counted anywhere
    ])
    c = compare(scored, WINDOW)
    assert [r["date"].day for r in c["warned_in_window"]] == [16]
    assert [r["date"].day for r in c["warned_outside_window"]] == [15]
    assert [r["date"].day for r in c["window_without_warning"]] == [17, 18]
    assert c["window_nights"] == 3


def test_report_is_labelled_as_news_not_station_data():
    c = compare(score_days([day("2023-01-16", -1)]), WINDOW)
    report = format_report({"x": c}, {"x": WINDOW})
    assert report.startswith(TRUTH_LABEL)
    assert "NOT station data" in report
    assert "16 Jan" in report


def write_case(tmp_path):
    data = tmp_path / "weather"
    data.mkdir()
    (data / "x.csv").write_text(WEATHER_HEADER + "2023-01-16,x,-1,0,2,-2\n2023-01-25,x,-1,0,2,-2\n",
                                encoding="utf-8")
    (data / "y.csv").write_text(WEATHER_HEADER + "2023-01-16,y,-1,0,2,-2\n", encoding="utf-8")
    truth = tmp_path / "truth.csv"
    truth.write_text(TRUTH_HEADER + "x,potato,2023-01-16,2023-01-21,named,u\n", encoding="utf-8")
    return data, truth


def test_run_uses_only_districts_with_a_window(tmp_path):
    data, truth = write_case(tmp_path)
    results, _ = run(str(data), truth)
    assert list(results) == ["x"]
    assert len(results["x"]["warned_in_window"]) == 1
    assert len(results["x"]["warned_outside_window"]) == 1


def test_main_prints_report(tmp_path, capsys):
    data, truth = write_case(tmp_path)
    main(str(data), truth, str(tmp_path / "r.json"))
    assert TRUTH_LABEL in capsys.readouterr().out


def test_no_matching_district_fails(tmp_path):
    data, _ = write_case(tmp_path)
    truth = tmp_path / "t2.csv"
    truth.write_text(TRUTH_HEADER + "z,potato,2023-01-16,2023-01-21,e,u\n", encoding="utf-8")
    with pytest.raises(SystemExit):
        run(str(data), truth)


def test_real_truth_file_covers_three_districts():
    w = load_windows()
    assert set(w) == {"jalandhar", "hanumangarh", "bharatpur"}
    for v in w.values():
        assert v["start"] == date(2023, 1, 16) and v["end"] == date(2023, 1, 21)
        assert v["source_url"].startswith("https://www.downtoearth.org.in/")


def test_real_truth_file_sources():
    w = load_windows()
    assert w["jalandhar"]["source_url"].endswith("-87298")
    assert "16 and 21 Jan" in w["jalandhar"]["evidence"]
    assert w["hanumangarh"]["source_url"].endswith("-87256")
    assert w["bharatpur"]["evidence"] == "weak evidence: photo caption only"


def test_main_writes_json(tmp_path, capsys):
    import json
    data, truth = write_case(tmp_path)
    out = tmp_path / "out" / "replay.json"
    main(str(data), truth, str(out))
    d = json.loads(out.read_text(encoding="utf-8"))["districts"]["x"]
    assert d["warned_inside"] == ["2023-01-16"] and d["warned_outside"] == ["2023-01-25"]
    assert d["missed"] == [] and d["evidence_strength"] == "reported" and d["source_url"] == "u"
