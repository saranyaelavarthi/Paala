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

Tests: `python -m pytest -q` gives 28 passed.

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

## Replay result (January 2023, checked against news reports)

**Truth is a news-reported window, not station data.** Down To Earth reported ground-frost
crop damage in north India in mid-January 2023. The window is **16-21 Jan** for all three
districts, stored in `data/truth/jan2023_news_frost.csv`. The articles give no exact nightly
dates. The 20 Jan article says damage came "in the last four days" (about 16-19 Jan), so frost
may not have hit every night in the window. Dates are the morning of each minimum temperature.

| district (crop) | evidence | warned inside window | warned outside window | window nights with no warning |
|---|---|---|---|---|
| jalandhar (potato) | named in article text | 3 (16-18 Jan) | 2 (15, 27 Jan) | 3 (19-21 Jan) |
| hanumangarh (mustard) | named in article text | 2 (16-17 Jan) | 6 (5, 6, 14, 15, 27, 28 Jan) | 4 (18-21 Jan) |
| bharatpur (mustard) | **weak**: only a photo caption dated 21 Jan | 3 (16-18 Jan) | 2 (5, 8 Jan) | 3 (19-21 Jan) |

How to read this honestly:
- The score warned at the start of the reported frost spell in all three districts (16-17 Jan,
  and 18 Jan in two of them).
- It went quiet for 19-21 Jan everywhere. We can't tell if those were real misses or if the
  frost had already ended, because the articles don't give night-by-night dates.
- Warnings outside the window are not proven false alarms. The news only covers the damage
  that got reported. Hanumangarh has the most (6), and 14-15 Jan come just before the window.
- Thresholds were **not** changed after seeing these results. The earlier proxy check
  (min temp ≤2 °C from the same data) was removed because it was circular.
- Sources:
  - https://www.downtoearth.org.in/news/climate-change/frost-causes-heavy-damage-to-potato-vegetable-crops-in-north-india-87256 (20 Jan 2023; names Jalandhar and Hanumangarh)
  - https://www.downtoearth.org.in/amp/story/agriculture/rain-frost-damage-acres-of-mustard-crop-sown-this-rabi-season-87375 (30 Jan 2023; Hanumangarh in the text, Bharatpur only in a photo caption; also mentions rain and hail on 29 Jan)

## What I could not check

- Night-by-night frost dates. The news gives a window only, and there is no station data.
- Every advice row. They are first drafts. The Hindi needs a native speaker to read it, and
  each row needs a real source (ICAR / KVK / state agriculture department) in `source_url`.
- The mustard **pod** stage row says "no heavy irrigation + smoke". I am least sure of this
  row. The project rules only cover flowering mustard (no irrigation) and potato (light irrigation).

## Next steps

1. Find a source for each advice row and put the URL in `source_url` (this replaces `TO VERIFY`).
2. Find IMD station minimum temps or KVK reports for 16-21 Jan to firm up the news window
   (Bharatpur most of all).
3. For a fair test, score with Open-Meteo's *historical forecast* API (what was forecast
   that afternoon) and check it against observed values.
4. Then build the SAM / Lambda handler that calls `frost_score` + `get_advice`.
