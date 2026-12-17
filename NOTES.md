# Notes

## What exists (Dec 17 2026)

| Part | File | Status |
|---|---|---|
| Weather download | `backend/fetch_weather.py` | Done. `python -m backend.fetch_weather` |
| Jan 2023 data | `data/jan2023/{hanumangarh,bharatpur,jalandhar}.csv` | 31 days each, no gaps |
| Advice table | `rules/advice.csv` | Draft. **Every row is `source: TO VERIFY`** |
| Frost score | `backend/frost.py` | Done |
| Advice lookup | `backend/advice.py` | Done |
| Replay | `backend/replay.py` | Done. `python -m backend.replay` |

Tests: `python -m pytest -q` gives 31 passed.

## Data

- Source: Open-Meteo archive API (ERA5 reanalysis), daily values, Asia/Kolkata time zone.
- Columns: `temperature_2m_min`, `cloud_cover_mean`, `wind_speed_10m_max`,
  `wind_speed_10m_mean`, `dew_point_2m_mean`, `dew_point_2m_min`.
- Grid points used: Hanumangarh 29.58, 74.32 · Bharatpur 27.22, 77.49 · Jalandhar 31.33, 75.58
  (the API snaps these to its nearest grid cell; the real coordinates are in each CSV).
- Reanalysis is a smoothed grid of about 10-25 km. On clear, calm nights it usually reads
  **warmer** than a field or weather station would, so it probably undercounts frost nights.

## Frost score (`backend/frost.py`)

Points out of 100. The thresholds were set **before** the replay ran and have not been changed since.

| Signal | Points |
|---|---|
| Min temp ≤0 / ≤2 / ≤4 / ≤6 °C | 50 / 40 / 25 / 10 |
| Cloud cover ≤20 / ≤50 % | 20 / 10 |
| Mean wind ≤5 / ≤10 km/h | 15 / 8 |
| Dew point (daily min) ≤0 / ≤3 °C | 15 / 8 |

If the min temp is above 6 °C the score is 0. Levels: high ≥70, medium ≥50, low otherwise.
Medium or high sends a warning.

## Replay result (January 2023, 3 districts, 93 nights)

Truth is a **proxy**: a night counts as frost when the 2 m min temp is ≤2 °C in the same data.

| district | hits | misses | false alarms | quiet |
|---|---|---|---|---|
| bharatpur | 0 | 0 | 5 | 26 |
| hanumangarh | 1 | 0 | 7 | 23 |
| jalandhar | 3 | 0 | 2 | 26 |
| **total** | **4** | **0** | **14** | **75** |

Hit rate 100 %; 78 % of warnings were false alarms against this proxy.

How to read this honestly:
- **0 misses means little.** Min temp is both a score input and the truth, so a miss could
  only happen on a cold night that is also cloudy and windy. That never happened this month.
- **14 false alarms.** All of them are clear, calm nights with a min temp of 2.1-4.0 °C.
  Crops can get frost at those air temperatures because the ground gets colder than the
  air 2 m up, and reanalysis reads warm, so some of these may have been real frost. **We
  cannot tell from this data.** They are reported as false alarms and the thresholds were
  not changed to hide them.
- This replay checks how the scoring behaves. It is **not** a forecast skill test: it uses
  the weather as it happened, not what was forecast at 17:00.

## What I could not check

- Real frost on these dates (IMD reports, KVK advisories, news). No truth data is in the repo.
- Every advice row. They are first drafts. The Hindi needs a native speaker to read it, and
  each row needs a real source (ICAR / KVK / state agriculture department) in `source_url`.
- The mustard **pod** stage row says "no heavy irrigation + smoke". I am least sure of this
  row. The project rules only cover flowering mustard (no irrigation) and potato (light irrigation).

## Next steps

1. Find a source for each advice row and put the URL in `source_url` (this replaces `TO VERIFY`).
2. Collect real frost dates for Jan 2023 in these districts (IMD station Tmin or press
   reports) and add them to the replay as the truth instead of the proxy.
3. For a fair test, score with Open-Meteo's *historical forecast* API (what was forecast
   that afternoon) and check it against observed values.
4. Then build the SAM / Lambda handler that calls `frost_score` + `get_advice`.
