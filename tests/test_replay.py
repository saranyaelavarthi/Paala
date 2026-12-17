import pytest

from backend.replay import classify, format_report, main, replay_days, summarize


def day(date, tmin, cloud=0, wind=2, dew=-2, district="x"):
    return {
        "date": date, "district": district, "temperature_2m_min": str(tmin),
        "cloud_cover_mean": str(cloud), "wind_speed_10m_mean": str(wind),
        "dew_point_2m_min": str(dew),
    }


@pytest.mark.parametrize("warned,frost,expected", [
    (True, True, "hit"), (False, True, "miss"),
    (True, False, "false_alarm"), (False, False, "correct_quiet"),
])
def test_classify(warned, frost, expected):
    assert classify(warned, frost) == expected


def test_replay_counts_each_outcome():
    days = [
        day("d1", -1),                               # cold, clear, calm -> hit
        day("d2", 1, cloud=100, wind=30, dew=10),    # cold but cloudy/windy -> miss
        day("d3", 4),                                # 4 C clear calm dry -> warn, no frost -> false alarm
        day("d4", 10),                               # warm -> quiet
    ]
    outcomes = [r["outcome"] for r in replay_days(days)]
    assert outcomes == ["hit", "miss", "false_alarm", "correct_quiet"]
    s = summarize(replay_days(days))
    assert (s["hits"], s["misses"], s["false_alarms"], s["correct_quiet"]) == (1, 1, 1, 1)
    assert s["hit_rate"] == 0.5 and s["false_alarm_ratio"] == 0.5


def test_summary_handles_no_frost_and_no_warnings():
    s = summarize(replay_days([day("d1", 10)]))
    assert s["hit_rate"] is None and s["false_alarm_ratio"] is None


def test_report_lists_misses_and_false_alarms():
    report = format_report({"x": replay_days([day("d2", 1, 100, 30, 10), day("d3", 4)])})
    assert "Misses:" in report and "d2" in report
    assert "False alarms:" in report and "d3" in report
    assert "TOTAL" in report


def test_main_reads_csv_dir(tmp_path, capsys):
    (tmp_path / "x.csv").write_text(
        "date,district,temperature_2m_min,cloud_cover_mean,wind_speed_10m_mean,dew_point_2m_min\n"
        "2023-01-01,x,-1,0,2,-2\n", encoding="utf-8")
    main(str(tmp_path))
    assert "TOTAL" in capsys.readouterr().out


def test_main_fails_on_empty_dir(tmp_path):
    with pytest.raises(SystemExit):
        main(str(tmp_path))
