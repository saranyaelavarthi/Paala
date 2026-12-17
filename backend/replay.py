"""Replay the frost score over past daily weather and count hits, misses and false alarms.

Usage: python -m backend.replay [data_dir]

Ground truth: we have no field frost reports yet, so a night counts as a
"frost night" when the recorded 2 m minimum temperature is at or below
FROST_TRUTH_C. This is a proxy. It also comes from the same data the score
uses, so this replay checks how the score behaves; it does not measure how
well a forecast would have done.
"""
import csv
import sys
from collections import Counter
from pathlib import Path

from backend.frost import frost_score

FROST_TRUTH_C = 2.0


def load_days(path):
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def classify(warned, frost):
    if warned and frost:
        return "hit"
    if frost:
        return "miss"
    if warned:
        return "false_alarm"
    return "correct_quiet"


def replay_days(days):
    results = []
    for d in days:
        tmin = float(d["temperature_2m_min"])
        s = frost_score(
            min_temp_c=tmin,
            cloud_cover_pct=float(d["cloud_cover_mean"]),
            wind_kmh=float(d["wind_speed_10m_mean"]),
            dew_point_c=float(d["dew_point_2m_min"]),
        )
        frost = tmin <= FROST_TRUTH_C
        results.append({
            "date": d["date"],
            "district": d["district"],
            "tmin": tmin,
            "score": s.score,
            "level": s.level,
            "frost_proxy": frost,
            "outcome": classify(s.warn, frost),
        })
    return results


def summarize(results):
    c = Counter(r["outcome"] for r in results)
    hits, misses, fa = c["hit"], c["miss"], c["false_alarm"]
    return {
        "days": len(results),
        "hits": hits,
        "misses": misses,
        "false_alarms": fa,
        "correct_quiet": c["correct_quiet"],
        # share of frost nights we warned about
        "hit_rate": hits / (hits + misses) if hits + misses else None,
        # share of warnings that were not frost nights
        "false_alarm_ratio": fa / (hits + fa) if hits + fa else None,
    }


def _pct(x):
    return "n/a" if x is None else f"{x:.0%}"


def format_report(by_district):
    lines = [f"Frost truth (proxy): 2 m min temp <= {FROST_TRUTH_C} C", ""]
    lines.append(f"{'district':<12} {'days':>4} {'hits':>4} {'miss':>4} {'f.a.':>4} {'quiet':>5} {'hit rate':>8} {'FAR':>5}")
    all_results = []
    for name, results in by_district.items():
        all_results += results
        s = summarize(results)
        lines.append(f"{name:<12} {s['days']:>4} {s['hits']:>4} {s['misses']:>4} {s['false_alarms']:>4} "
                     f"{s['correct_quiet']:>5} {_pct(s['hit_rate']):>8} {_pct(s['false_alarm_ratio']):>5}")
    s = summarize(all_results)
    lines.append(f"{'TOTAL':<12} {s['days']:>4} {s['hits']:>4} {s['misses']:>4} {s['false_alarms']:>4} "
                 f"{s['correct_quiet']:>5} {_pct(s['hit_rate']):>8} {_pct(s['false_alarm_ratio']):>5}")
    for label, key in (("Misses", "miss"), ("False alarms", "false_alarm")):
        lines += ["", f"{label}:"]
        rows = [r for r in all_results if r["outcome"] == key]
        for r in rows:
            lines.append(f"  {r['district']:<12} {r['date']}  tmin={r['tmin']:>5.1f}  score={r['score']:>3}  {r['level']}")
        if not rows:
            lines.append("  none")
    return "\n".join(lines)


def main(data_dir="data/jan2023"):
    by_district = {}
    for path in sorted(Path(data_dir).glob("*.csv")):
        by_district[path.stem] = replay_days(load_days(path))
    if not by_district:
        raise SystemExit(f"no CSV files in {data_dir}")
    print(format_report(by_district))


if __name__ == "__main__":
    main(*sys.argv[1:])
