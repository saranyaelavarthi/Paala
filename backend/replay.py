"""Replay the frost score over past daily weather and compare it with news-reported frost.

Usage: python backend/replay.py [data_dir] [truth_csv]

Ground truth is a NEWS-REPORTED WINDOW, not station data: Down To Earth reported
ground frost damage in north India in mid/late January 2023. The window per
district is in data/truth/jan2023_news_frost.csv. Articles give no exact
nightly dates, so the window is approximate, and frost may not have hit every
night inside it.

Each weather row's date is the day of that morning's minimum temperature.
For each district we report:
- warnings on nights inside the window,
- warnings on nights outside the window,
- nights inside the window with no warning.
"""
import csv
import json
import sys
from datetime import date
from pathlib import Path

from frost import frost_score

TRUTH_LABEL = "Truth: news-reported frost window (Down To Earth, Jan 2023), NOT station data"
DEFAULT_TRUTH = Path("data/truth/jan2023_news_frost.csv")


def load_csv(path):
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def load_windows(path=DEFAULT_TRUTH):
    windows = {}
    for row in load_csv(path):
        windows[row["district"]] = {
            "start": date.fromisoformat(row["start"]),
            "end": date.fromisoformat(row["end"]),
            "crop": row["crop"],
            "evidence": row["evidence"],
            "source_url": row["source_url"],
        }
    return windows


def score_days(days):
    out = []
    for d in days:
        s = frost_score(
            min_temp_c=float(d["temperature_2m_min"]),
            cloud_cover_pct=float(d["cloud_cover_mean"]),
            wind_kmh=float(d["wind_speed_10m_mean"]),
            dew_point_c=float(d["dew_point_2m_min"]),
        )
        out.append({
            "date": date.fromisoformat(d["date"]),
            "tmin": float(d["temperature_2m_min"]),
            "score": s.score,
            "level": s.level,
            "warn": s.warn,
        })
    return out


def compare(scored, window):
    """Split scored nights by warning and by whether they fall in the news window."""
    def inside(r):
        return window["start"] <= r["date"] <= window["end"]

    return {
        "warned_in_window": [r for r in scored if r["warn"] and inside(r)],
        "warned_outside_window": [r for r in scored if r["warn"] and not inside(r)],
        "window_without_warning": [r for r in scored if not r["warn"] and inside(r)],
        "window_nights": sum(1 for r in scored if inside(r)),
        "nights": [{"date": r["date"], "tmin": r["tmin"], "warn": r["warn"]} for r in scored],
    }


def _dates(rows):
    return ", ".join(r["date"].strftime("%d %b") for r in rows) or "none"


def format_report(results, windows):
    lines = [TRUTH_LABEL, ""]
    for district, c in results.items():
        w = windows[district]
        lines.append(f"{district} ({w['crop']}), window {w['start']:%d %b} - {w['end']:%d %b}"
                     f" [{c['window_nights']} nights]")
        lines.append(f"  evidence: {w['evidence']}")
        lines.append(f"  warnings inside window : {len(c['warned_in_window']):>2}  {_dates(c['warned_in_window'])}")
        lines.append(f"  warnings outside window: {len(c['warned_outside_window']):>2}  {_dates(c['warned_outside_window'])}")
        lines.append(f"  window nights, no warn : {len(c['window_without_warning']):>2}  {_dates(c['window_without_warning'])}")
        lines.append("")
    return "\n".join(lines).rstrip()


def run(data_dir="data/jan2023", truth_csv=DEFAULT_TRUTH):
    windows = load_windows(truth_csv)
    results = {}
    for path in sorted(Path(data_dir).glob("*.csv")):
        if path.stem not in windows:
            continue
        results[path.stem] = compare(score_days(load_csv(path)), windows[path.stem])
    if not results:
        raise SystemExit(f"no weather CSV in {data_dir} matches a district in {truth_csv}")
    return results, windows


DEFAULT_JSON = Path("frontend/public/replay.json")


def evidence_strength(evidence):
    return "weak" if evidence.lower().startswith("weak") else "reported"


def to_json(results, windows):
    def days(rows):
        return [r["date"].isoformat() for r in rows]

    return {
        "truth_label": TRUTH_LABEL,
        "districts": {
            name: {
                "crop": windows[name]["crop"],
                "window": [windows[name]["start"].isoformat(), windows[name]["end"].isoformat()],
                "window_nights": c["window_nights"],
                "warned_inside": days(c["warned_in_window"]),
                "warned_outside": days(c["warned_outside_window"]),
                "missed": days(c["window_without_warning"]),
                "nights": [{"date": n["date"].isoformat(), "tmin": n["tmin"], "warned": n["warn"]} for n in c["nights"]],
                "evidence": windows[name]["evidence"],
                "evidence_strength": evidence_strength(windows[name]["evidence"]),
                "source_url": windows[name]["source_url"],
            }
            for name, c in results.items()
        },
    }


def write_json(results, windows, path=DEFAULT_JSON):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(to_json(results, windows), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main(data_dir="data/jan2023", truth_csv=DEFAULT_TRUTH, json_path=DEFAULT_JSON):
    results, windows = run(data_dir, truth_csv)
    print(format_report(results, windows))
    write_json(results, windows, json_path)
    print(f"\nwrote {json_path}")


if __name__ == "__main__":
    main(*sys.argv[1:])
