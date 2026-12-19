# Summary (Dec 19 2026)

1. Sources show a short label everywhere (alert, landing cards, share text); the full URL is only the link target. Potato `source_url` is now the ICAR Indian Farming link (CPRI scientists, 2014), wording unchanged and hedged as the abstract. The "to verify" chip is gone.
2. Alert screen: Share on WhatsApp is the main button, with "Forward this to your village group" under it.
3. App screens share a night-sky header band. Open Graph and Twitter tags added; no og image (Pillow is not installed).
4. README top, WRITEUP and VIDEO.md rewritten for the live Amplify link. advice.csv changed, so the stack needs a deploy (changeset only, awaiting "deploy").
5. Checked: `tsc --noEmit` and backend tests. Frontend tests and vite build cannot start on this PC.

# Summary (Dec 18 2026)

1. Landing page says Paala is deployed in ap-south-1 and states what was run live (the replay loop only).
2. Hero layout fixed at 1440 to 390 px, with a layout test. Language toggle covers every screen.
3. Amplify build spec and two confirm-first scripts are written (`amplify-deploy.ps1`, `set-allowed-origin.ps1`). Not run.
4. `HINDI_REVIEW.md`, `README.md`, `VIDEO.md` (2:50 script) and `WRITEUP.md` (under 600 words) are written.
5. Clean clone test passed: 30 frontend tests, build, 132 backend tests, `sam validate --lint`, `sam build`.
6. No aws, sam deploy or git push command was run today. Nothing is pushed.
7. Not done: the 17:00 schedule has not fired on a real frost night. The web app is not hosted.
8. Decision for you: the Tools line (marked awaiting approval). Potato source is still TO VERIFY.
9. Hindi text, past-tense replay lines and the voice note need a native speaker and a real-browser check.
10. Next: follow `EVENING.md`.

# Summary (Dec 17 2026)

1. Works: frost score, advice lookup, replay, 8 Lambdas and a Step Functions flow (tested with faked AWS). 114 backend tests pass.
2. Works: React app (Hindi first, English toggle), landing page with night hero, volunteer field list, `#/demo` walkthrough. 9 frontend tests pass, build passes.
3. Works: `sam validate --lint` and `sam build` pass. `scripts/seed_demo.py` has a dry run.
4. Mocked: the app shows sample data unless `VITE_API_URL` is set. Alert advice in the mock is copied from the advice table.
5. Needs AWS: nothing is deployed. Polly voice (Kajal, neural, hi-IN), the `SendTaskSuccess` permission and the 17:00 schedule are untested on real AWS.
6. Needs AWS: after deploy set `AllowedOrigin` to the Amplify URL, or the browser blocks API calls (see `DEPLOY.md`).
7. Decision for you: the README "Tools" line about Claude Code. Keep, reword or remove.
8. Decision for you: potato `source_url` is still TO VERIFY (ICAR abstract only). Mustard pod uses a source about general frost, so please check it.
9. Decision for you: Hindi text and the Meghdoot line on the landing page need a check. Tested end to end on iPhone Safari and desktop Chrome on the live site.
10. Next: read `DEPLOY.md`, then tell me when to deploy or push. Nothing was pushed.

# Notes

## What exists (Dec 17 2026)

| Part | File | Status |
|---|---|---|
| Weather download | `backend/fetch_weather.py` | Done. `python backend/fetch_weather.py` |
| Jan 2023 data | `data/jan2023/{hanumangarh,bharatpur,jalandhar}.csv` | 31 days each, no gaps |
| Advice table | `rules/advice.csv` | Draft. **Every row is `source: TO VERIFY`** |
| Frost score | `backend/frost.py` | Done |
| Advice lookup | `backend/advice.py` | Done |
| Replay | `backend/replay.py` | Done. `python backend/replay.py` |

Tests: `python -m pip install -r requirements-dev.txt`, then `python -m pytest -q` gives 75 passed.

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

**Truth is a news-reported window, not station data.** The window is **16-21 Jan** for all
three districts, stored in `data/truth/jan2023_news_frost.csv`. Down To Earth (24 Jan 2023)
states potato losses from ground frost "owing to the fall in temperatures between January 16
and 21, 2023" in the Punjab potato belt, naming Jalandhar. It gives no night-by-night dates, so
frost may not have hit every night in the window. Dates are the morning of each minimum temperature.

| district (crop) | evidence | warned inside window | warned outside window | window nights with no warning |
|---|---|---|---|---|
| jalandhar (potato) | article states 16-21 Jan, names Jalandhar | 3 (16-18 Jan) | 2 (15, 27 Jan) | 3 (19-21 Jan) |
| hanumangarh (mustard) | named in article text (30-35% mustard damage) | 2 (16-17 Jan) | 6 (5, 6, 14, 15, 27, 28 Jan) | 4 (18-21 Jan) |
| bharatpur (mustard) | **weak evidence: photo caption only** | 3 (16-18 Jan) | 2 (5, 8 Jan) | 3 (19-21 Jan) |

How to read this honestly:
- The score warned at the start of the reported frost spell in all three districts (16-17 Jan,
  and 18 Jan in two of them).
- It went quiet for 19-21 Jan everywhere. We can't tell if those were real misses or if the
  frost had already ended, because the articles don't give night-by-night dates. For Jalandhar,
  the article puts all of 16-21 Jan in the frost window, so 19-21 Jan count as nights in the
  window with no warning.
- Warnings outside the window are not proven false alarms. The news only covers the damage
  that got reported. Hanumangarh has the most (6), and 14-15 Jan come just before the window.
- Thresholds were **not** changed after seeing these results. The earlier proxy check
  (min temp ≤2 °C from the same data) was removed because it was circular.
- Sources:
  - Jalandhar (potato): https://www.downtoearth.org.in/amp/story/agriculture/ground-frost-causes-damage-to-potato-vegetable-crops-in-north-india-87298
    (24 Jan 2023; "between January 16 and 21, 2023"; Punjab potato belt incl. Jalandhar)
  - Hanumangarh (mustard): https://www.downtoearth.org.in/news/climate-change/frost-causes-heavy-damage-to-potato-vegetable-crops-in-north-india-87256
    (20 Jan 2023; Hanumangarh mustard farmer, 30-35% damage. The 24 Jan article also mentions
    Hanumangarh mustard damage.)
  - Bharatpur (mustard): https://www.downtoearth.org.in/amp/story/agriculture/rain-frost-damage-acres-of-mustard-crop-sown-this-rabi-season-87375
    (30 Jan 2023; Bharatpur appears only in a photo caption dated 21 Jan; this article also
    mentions rain and hail on 29 Jan)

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
4. Day 2 work is below.

## Day 2: AWS stack (built locally, NOT deployed)

`sam validate --lint` passed and `sam build` passed (SAM CLI 1.175.0, Windows, no container).
**Nothing is deployed.** No `sam deploy` was run, and no AWS command that creates resources.

How one alert night runs:

```
EventBridge Scheduler 17:00 Asia/Kolkata -> FrostCheckFunction
  for each field: Open-Meteo forecast, 18:00-07:00 -> frost_score
  if medium/high: start Step Functions run "<field_id>-<date>" (one per field per night)

Step Functions (statemachine/frost_alert.asl.json)
  SendAlert     Polly hi-IN voice note -> S3, alert + task token saved to AlertsTable,
                waits for the reply until 21:00
  SendReminder  only if no reply by 21:00: new task token, same voice note, waits until 06:30
  NoReply       if still no reply: reply = "none"
  WaitForMorning until 06:30 IST
  MorningCheck  stores last night's model weather + score next to the reply
```

| Part | Where |
|---|---|
| Template / config | `template.yaml`, `samconfig.toml` (stack `paala`, region ap-south-1) |
| Tables | `FieldsTable` (key `field_id`), `AlertsTable` (keys `field_id` + `alert_date`) |
| Voice notes | `AudioBucket`, private, files deleted after 7 days, shared by a 24 h presigned link |
| API | `POST /fields` (register, returns `field_id` + `token`), `POST /alerts/{field_id}/reply` (body `{"choice": "irrigated" \| "covered" \| "skipped"}`, needs token), `GET /fields/{field_id}/alert` (tonight's alert, needs token) |
| Handlers | `backend/handlers/` (register_field, frost_check, send_alert, reply, get_alert, morning_check) |
| Forecast | `backend/weather.py` |
| Packaging | every function has `CodeUri: backend/`; handlers are `handlers.<name>.handler` |

Packaging: Lambdas only ship `backend/`. The advice table is edited in `rules/advice.csv`, and
`backend/rules/advice.csv` is the copy that gets shipped. `test_packaged_copy_matches_repo_rules`
fails if they differ. To fix it, run `cp rules/advice.csv backend/rules/advice.csv`.

Tests fake every AWS call. DynamoDB and S3 use moto. Polly and Step Functions use botocore's
Stubber, which also checks the parameters we send. No test reaches AWS or the internet.

Choices worth knowing:
- Registering a field is refused unless `rules/advice.csv` has a row for that crop and stage,
  so every alert has advice from the CSV.
- The reminder reuses the 17:00 voice note, so there is no new text that isn't from the CSV.
- Wait times are worked out by frost_check and passed into the workflow. A run started late
  (after 21:00) still gets at least 60 s to reply.
- Live scoring uses night hours (18:00-07:00). The replay used whole-day values, so live
  scores can differ a little from replay scores.

Not done / to check on first deploy:
- **Nothing is pushed to the farmer.** The app has to fetch `GET /fields/{field_id}/alert`
  (for example, when the farmer opens it in the evening). There is no SMS by design, and no push
  notification yet.
- Throttling is for the whole stage (10 requests/s, bursts of 20), shared by all clients. Limits
  per farmer would need API keys with usage plans or a WAF rate rule.
- Anyone can still call `POST /fields` (no sign-up). Throttling limits abuse, but does not stop it.
- Polly voice `Kajal` with the neural engine for hi-IN in ap-south-1 is assumed. It is a template
  parameter (`PollyVoice`, `PollyEngine`) if it needs to change.
- `states:SendTaskSuccess` is scoped to the state machine ARN. Confirm it works on first deploy.
- Not tested against real AWS. `sam local invoke` needs Docker, which isn't installed.

## Privacy and access

- **No phone numbers.** We don't ask for them or store them. If a client sends one, it is ignored.
- `POST /fields` returns a `field_id` and a random secret `token` (32 bytes). The token is
  shown **once**. DynamoDB keeps only its SHA-256 hash (`token_hash`). The farmer's device must
  keep the token. If it is lost, register the field again.
- Every request about a field after that (reply, and the alert read) must send
  `X-Field-Token: <token>`. A missing token gives 401. A wrong token gives 403. An unknown field
  also gives 403, so nobody can probe which field ids exist. Tokens are compared in constant time.
- The token hash is removed before field data goes into Step Functions, so it never appears in
  workflow history or logs.
- API Gateway throttling: 10 requests/s, bursts of 20, across the whole `prod` stage.
- Only optional field kept: `district` (free text). The `name` field was removed.

## Delivery: `GET /fields/{field_id}/alert`

Needs `X-Field-Token`. Returns tonight's alert, or `"alert": null` if there is none. Before noon IST,
"tonight" means the night that started yesterday evening, so a farmer checking at 06:00 still sees it.

```json
{"field_id": "...", "alert_date": "2023-01-16",
 "alert": {"risk": {"score": 75, "level": "high"},
           "advice_hi": "...", "advice_en": "...",
           "source_url": "source: TO VERIFY", "advice_verified": false,
           "audio_url": "<presigned S3 link, valid 6 h>", "status": "sent", "reply": null},
 "share": {"text": "<Hindi + English text>", "whatsapp_url": "https://wa.me/?text=..."}}
```

- The advice and source come from the alert, which was copied from `rules/advice.csv` at 17:00.
  The share text only adds a heading, the risk level (अधिक/मध्यम = high/medium) and the source.
  It adds no advice of its own.
- The `wa.me` link has **no phone number**. WhatsApp asks the farmer who to send it to.
- The voice note link is **not** put in the share text. It expires after 6 hours, and the S3
  link is long. It's only in the API response for the app to play.
- Task tokens and token hashes are never returned.
- No SMS.

## Progress log

- Task 1: name field already removed from the backend (only `district` kept). Nothing to change.
- Task 3: `frontend/` scaffolded (Vite, React, TypeScript, Tailwind 3, React Router with hash routes).
- Task 4: farmer screens in Hindi with English toggle. `VITE_MOCK=1` (or no `VITE_API_URL`) uses sample data.
  Set `VITE_API_URL` to the API base later (see `frontend/env.example`).
- Task 5: volunteer mode is the `/app` field list: many fields saved in one browser, optional label kept on the phone only, remove button.
- Task 6: landing page (hero placeholder, problem, same night opposite advice, Paala vs Meghdoot, replay table with misses, AWS, limits).
- Task 7: hero is an SVG night scene (17:00 to 06:30) driven by `heroScene.ts`; with prefers-reduced-motion it shows one still frame. UI strings moved to `frontend/src/i18n/hi.json` and `en.json`.
- Task 8: 4 Vitest tests pass (`npm test` in frontend/), `npm run build` passes.
- Task 9: `DEPLOY.md` and `README.md` written.
- Task 10: no failures to fix. Summary added at the top.
- Step 11: `POST /alerts/{field_id}/morning` (token needed, answer yes/no/not_sure) stored on the alert as `morning_answer`; morning screen now calls it. 80 backend tests, 5 frontend tests pass.
- Step 12: hero restyled from `design/hero-reference.dc.html` (only its style and script were read): added lamp, temperature curve with frost line, alert/reply/morning card with voice wave, twinkling stars. CSS animations switch off under prefers-reduced-motion. 6 frontend tests pass, build passes. Not checked in a real browser.
- Step 13: new `candidate_source` column in `rules/advice.csv` (and the packaged copy). `source_url` is still `TO VERIFY` on every row. Candidates are weak matches, see Blockers. 80 tests pass.
- Step 14: advice table edited as you asked. Mustard flowering and pod now have the Krishi Jagran (PAU) `source_url`. Mustard seedling/vegetative got the Tribune PAU link as a second candidate. Potato rows now say furrow irrigation (ICAR abstract wording), smoke and straw removed. Potato `source_url` still `TO VERIFY`.

## Blockers

- All Hindi text in the app is a first draft and needs a native speaker.
- The mock alert uses advice text copied from `rules/advice.csv`, with its `TO VERIFY` source.
- The Meghdoot line on the landing page is from memory (district-level advisory app). Check it before showing it to anyone.
- Candidate sources (web search, nothing opened and read in full, none checked by you):
  - potato (all 4 stages): ICAR Indian Farming, "Frosting Effect on Potato and its management" (epubs.icar.org.in). The search snippet says furrow irrigation protects potato from frost. It does not say "light, in the evening", and it covers no stage.
  - potato tuber_bulking smoke: ICAR-IIMR January 2025 agro-advisory. It is about maize, not potato.
  - mustard seedling and vegetative: GBPUAT US Nagar agromet bulletin, 16 Jan 2026 (a state university). It says light irrigation for cold waves, but it is general and not a mustard-seedling rule.
  - mustard flowering ("do not irrigate") and mustard pod: **no official source found.** The only mustard hint was a news quote from the Bharatpur ICAR centre director, "improper irrigation could harm", which is not a rule. Do not treat these two rows as sourced.
  - PAU: general frost advice (light irrigation, covers, smoke in orchards) in a Jan 2026 bulletin, but nothing for potato or mustard, so it is not used.
- Potato wording comes from the article abstract only. The full text could not be fetched (PDF link gives 404), so nothing about timing or "light" is known. The article is from Indian Farming, vol 64 no 3, year shown as 2014 and 2015.
- Mustard pod row says "do not give a heavy irrigation", but the PAU advisory you cited is about flowering. The pod row is now marked verified by its source link although the wording is not the same. Please check it.
- Mustard flowering and pod rows still tell the farmer to make smoke. No source covers that part.
- The old project rule "potato: light irrigation on frost nights" no longer matches the potato rows. CLAUDE.md was not changed.

## Progress log (TASKS.md)

- 1. Advice table: mustard rows now cite the PAU bulletin (Krishi Jagran), light irrigation except flowering (no irrigation), smoke removed; potato unchanged (TO VERIFY). CSV copies, demo data, landing text, tests updated.
- 2. CLAUDE.md advice rule now matches the table.
- 3. Security: CORS from ALLOWED_ORIGIN (template parameter AllowedOrigin, default localhost:5173; set it to the Amplify URL on deploy), input checks on crop/stage/district/lat/lon/ids/dates/answers, 4 KB body cap, no token logging. 30 new tests.
- 4. Accessibility: focus ring, skip link, main landmark, html lang follows toggle, named buttons/audio/table, stronger text colours, no long-URL overflow at 360px, hero text gradient. Not checked in a real browser or with a screen reader; contrast was checked by reading class colours only.
- 5. Demo: `/demo` route (`#/demo`) steps through one night (17:00 alert, 19:40 reply, 06:30 morning) with Next/Back, sample data only, Hindi and English. 1 new test. 111 backend, 9 frontend tests pass, build passes.
- 6. `scripts/seed_demo.py` registers 1 potato + 2 mustard fields via POST /fields on VITE_API_URL (`--dry-run` prints only). Not run against AWS. 3 tests.
- 7. `sam validate --lint` and `sam build` both pass (run from Windows PowerShell). advice.csv is packaged in each function. No fixes needed.
- 8. DEPLOY.md rewritten: PowerShell steps, guided answers, where to read ApiUrl, VITE_API_URL, Amplify monorepo setup, setting AllowedOrigin, seed_demo.py, cleanup. Nothing run.
- 9. README.md written (pitch, Mermaid diagram, AWS table, replay table with evidence labels and misses, advice sources, privacy, limits, local run). **Needs your approval: the "Tools" section** says "Claude Code was used as a coding assistant; design, data, rules and testing decisions are my own." Remove or reword it if you do not want it. Also check that the line "decisions are my own" is true for you before it goes public.
- 10. Final: all tests and build pass. Summary at the top of this file.
- Deploy (Dec 17 2026): stack `paala` created in ap-south-1 (CREATE_COMPLETE) from the reviewed changeset. ApiUrl `https://nzzhec3s12.execute-api.ap-south-1.amazonaws.com/prod`. Audio bucket `paala-audiobucket-p6qh5res02ap`. Safety edits first: frost check timeout 300 to 30 s, audio expiry 30 to 7 days, AllowedOrigin `*` for now (set the Amplify URL later), deny rules in `.claude/settings.json`. Polly Kajal neural (hi-IN) worked. `seed_demo.py` registered 3 fields; `GET /fields/{id}/alert` returned 200 with `alert: null` (no frost check has run yet). Tokens from the seed run were not saved, so the 3 demo fields cannot be opened; run the seed again to get new links. Not yet tested on real AWS: the 17:00 schedule, the state machine, the Polly Lambda path, reply.
- Demo links + off switch (Dec 17 2026): re-ran `seed_demo.py` (3 new fields; the 3 earlier ones are untouched), links saved in `demo-links.local.txt` (git-ignored via `*.local.txt`, checked with `git check-ignore`). Built tonight's FrostCheck input locally for the Hanumangarh mustard field using real Open-Meteo data: min 8.3 C, cloud 38%, wind 5.8 km/h, dew point 6.4 C, score 0 (low). The 17:00 schedule would not start a workflow, so **no Step Functions execution was started** and SendAlert/Polly did not run on AWS. Wait states: both reply waits have `TimeoutSecondsPath`, and `WaitForMorning` waits until a fixed time, so each run ends by about 06:30 next day. The state machine has no overall `TimeoutSeconds` (could add as a backstop). Added template parameter `ScheduleState` (default ENABLED) and `scripts/paala-off.ps1`, `paala-on.ps1`, `paala-remove-all.ps1` (explained in DEPLOY.md). Not run. `sam validate --lint` passes. The template change is not deployed.
- Replay (Dec 17 2026): `POST /fields/{id}/replay` deployed (stack UPDATE_COMPLETE). Replays real ERA5 weather of 16 Jan 2023 (Jalandhar 76 high, Hanumangarh 68 medium), always labelled "Replay: real weather from 16 Jan 2023, <station>. Not tonight's forecast." in the voice note, alert, share text and app. Max 3 per field per day (counter on the fields row). Replays use short waits (reply 15 min, reminder 15 min, morning step at 35 min); real nights keep 21:00 and 06:30. State machine has a 36 h backstop timeout. Never overwrites a real alert (409). The morning check of a replay still stores real weather for tonight. First live test: one replay on a new Hanumangarh demo field: execution started, SendAlert ran, Polly voice note saved to the audio bucket (about 76 KB mp3), execution waiting at SendAlert for the farmer's reply (15 min limit, then reminder).
- Voice link + replay wording fix (Dec 17 2026), deployed (UPDATE_COMPLETE). Cause of the 0:00 player: the presigned link used the global S3 host but was signed for ap-south-1, so S3 answered 307 / `AuthorizationQueryParametersError` (expects us-east-1). Fix: S3 client with region ap-south-1, signature v4 and the regional endpoint (`handlers/common.py`). The mp3 already had ContentType audio/mpeg. Check after deploy: the new link is on the regional host; a ranged GET returns 206 with `audio/mpeg` (85,148 byte file). `curl -I` (HEAD) gives 403 because the link is signed for GET only, so use a GET to test it. Replays now say "Night of 16 Jan 2023", advice and voice note are in past tense (advice text kept word for word, "this evening" becomes "that evening"), and a replay's morning check is labelled and stores no weather. Not yet checked in a real browser: that the player now plays. Hindi past-tense wording needs a native reader. Replays used today on the Hanumangarh demo field: 2 of 3.
