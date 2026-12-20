# Paala

**Live: https://master.db4ml7uvfcm9i.amplifyapp.com**

**Demo video: https://youtu.be/YMt4gAcjwtI**

For farmers in north India who grow mustard or potato and prefer a Hindi voice note to reading a forecast.

Each field is registered once with its crop and growth stage. Every evening at 17:00 Paala checks the
forecast for that field and, if frost is likely, makes a Hindi voice note with advice for that crop and
stage. The volunteer records what the farmer did (Irrigated, Covered or Skipped), and the next morning
the damage answer. Paala asks for no phone numbers.

**Who does what.**
- A **village volunteer** registers the fields on one phone, opens tonight's alert, and forwards the
  Hindi voice note to the village WhatsApp group with the Share on WhatsApp button.
- The volunteer **records what each farmer did** (Irrigated, Covered or Skipped) and the **morning
  damage answer**, after asking in the group or by phone.
- A **farmer with a smartphone** can open their own field link and reply directly.
- Paala sends no SMS or WhatsApp messages itself.

## Try it in 30 seconds

1. Open https://master.db4ml7uvfcm9i.amplifyapp.com and tap **Open app**.
2. Register a field: **Mustard**, stage **Flowering**.
3. Tap **Replay a real frost night** (real weather from 16 Jan 2023, labelled REPLAY).
4. Wait a few seconds, then play the Hindi voice note.

Built for Winter Hacks (Dec 17-20, 2026). The app is hosted on AWS Amplify and the backend runs on AWS
in ap-south-1 (Mumbai) as the stack `paala`. The full loop (score, alert, Polly voice note, reply,
reminder, morning check) was run live on AWS using a replay of 16 Jan 2023. **The nightly 17:00 run
has not yet fired on a real frost night.** The unit tests fake every AWS call.

## More ways to try it

1. **Without AWS:** follow "Run locally" below, then open `http://localhost:5173/#/demo`. It steps
   through one frost night with sample data.
2. **Your own build against the deployed API:** set `VITE_API_URL` to the stack's `ApiUrl` output (see `DEPLOY.md`).
3. **Replays:** each field gets 3 replays a day, and a replay never overwrites a real alert.
4. **Reminder and morning check:** a replay uses short waits (reminder after 15 min, morning step at
   35 min) so you can see them. Real nights use 21:00 and 06:30.

## Screenshots

![Advice cards for flowering mustard and potato, each with its source](docs/screenshots/landing-cards.jpg)

*The same frost night, opposite advice: do not irrigate flowering mustard, furrow irrigation for potato, each with its source.*

![Replay alert on a phone with the Hindi voice note and the Share on WhatsApp button](docs/screenshots/alert-screen.jpg)

*A labelled replay alert for a demo field of flowering mustard in Hanumangarh (score 68): risk, advice, the Hindi voice note and the Share on WhatsApp button.*

![The voice note and short text forwarded into WhatsApp](docs/screenshots/whatsapp-voice.png)

*The voice note and the short text, forwarded into WhatsApp. This is a different demo field from the alert above: vegetative mustard in Bharatpur (score 61).*

## How it works

```mermaid
flowchart LR
  A[Farmer registers field<br/>crop + stage] --> B[17:00 IST<br/>EventBridge Scheduler]
  B --> C[Lambda: Open-Meteo forecast<br/>frost score]
  C -->|medium or high| D[Step Functions run<br/>one per field per night]
  C -->|low| X[No alert]
  D --> E[Advice from rules/advice.csv]
  E --> F[Polly hi-IN voice note<br/>saved in S3]
  F --> G[Reply recorded<br/>Irrigated / Covered / Skipped]
  G -->|no reply| H[21:00 reminder]
  G --> I[Wait until 06:30]
  H --> I
  I --> J[Morning check<br/>damage question]
```

The frost score is 0-100 from four signals: forecast minimum temperature, cloud cover, wind and
dew point. Medium (50+) or high (70+) sends a warning. The thresholds were set before the replay
was run and were not changed afterwards. Details are in `NOTES.md`.

**Advice is never invented.** Every sentence comes from `rules/advice.csv`, and each row has a source link.

## AWS services and why

| Service | Why |
|---|---|
| EventBridge Scheduler | Runs the check at 17:00 India time every day |
| Lambda (Python 3.12) | Frost check, register, reply, read alert, morning check |
| Step Functions | Waits for the reply until 21:00, sends the reminder, then waits until 06:30. A Lambda cannot wait that long. |
| DynamoDB | Fields and alerts, no phone numbers |
| Polly (hi-IN, neural) | Turns the advice into a Hindi voice note |
| S3 | Voice notes, private, deleted after 7 days |
| API Gateway | The app talks to the backend through it |
| Amplify Hosting | Hosts the React app |

Region: `ap-south-1`. Weather: Open-Meteo forecast and historical APIs.
Stack name `paala`, defined in `template.yaml`; the workflow is `statemachine/frost_alert.asl.json`.
Replays use `POST /fields/{field_id}/replay`.

## How the live replay works

The replay button starts the same Step Functions workflow as a real night, but with the stored
weather of 16 Jan 2023 (Open-Meteo reanalysis; Jalandhar scores 76 high, Hanumangarh 68 medium)
instead of tonight's forecast. It is labelled so nobody mistakes it for a real warning:

- The alert, the app screen, the share text and the voice note all say "Replay: real weather from
  16 Jan 2023. Not tonight's forecast", and the advice is in past tense ("On that night...").
- The advice text is still word for word from `rules/advice.csv`.
- Waits are shortened (15 min reply, 15 min reminder, morning step at 35 min) so a demo fits in minutes.
- The morning check of a replay is labelled and stores no weather.
- At most 3 replays per field per day, and none if a real alert already exists tonight.

## Replay: January 2023

The replay scores real January 2023 weather (Open-Meteo reanalysis) and compares it with a frost
window reported in the news. **There is no station data**, so this is a rough check, not proof.
Run it with `python backend/replay.py`.

| District (crop) | Evidence for the window | Warned inside window | Warned outside window | Window nights with no warning (misses?) |
|---|---|---|---|---|
| Jalandhar (potato) | Article states 16-21 Jan frost damage in the Punjab potato belt, names Jalandhar | 3 (16-18 Jan) | 2 (15, 27 Jan) | 3 (19-21 Jan) |
| Hanumangarh (mustard) | Named in article text (mustard farmer, 30-35% damage) | 2 (16-17 Jan) | 6 (5, 6, 14, 15, 27, 28 Jan) | 4 (18-21 Jan) |
| Bharatpur (mustard) | **Weak evidence: photo caption only** | 3 (16-18 Jan) | 2 (5, 8 Jan) | 3 (19-21 Jan) |

How to read it:

- The score warned at the start of the reported frost spell in all three districts.
- It went quiet for 19-21 Jan everywhere. The articles give a window, not night-by-night dates, so
  we cannot tell real misses from nights after the frost ended.
- Warnings outside the window are not proven false alarms. The news only covers damage that got reported.
- Reanalysis is smooth (about 10-25 km), so it probably reads warmer than a field would and undercounts frost.

## Advice sources

| Crop and stage | Advice | Source | Status |
|---|---|---|---|
| Mustard: seedling, vegetative, pod | Light irrigation on frost nights | [PAU advisory (via Krishi Jagran)](https://www.krishijagran.com/agriculture-world/pau-issues-advisory-for-farmers-warns-against-upcoming-cold-wave-week/) | Source given. The PAU text is about crops in general, so check it for the pod stage |
| Mustard: flowering | Do not irrigate | Same PAU advisory | Source given |
| Potato: all four stages | Furrow irrigation, worded as reported | [ICAR Indian Farming, CPRI scientists (2014)](https://epubs.icar.org.in/index.php/IndFarm/article/view/49947) | Source given. Wording follows the abstract only (furrow irrigation has been reported to prevent frost damage in potato to a large extent); the full text was not read |

No smoke advice is given because no source covers it.
The Hindi text is a first draft and needs a native speaker.

## Privacy

- No phone numbers are asked for or stored.
- Registering returns a random secret token, shown once. The server keeps only its SHA-256 hash.
  Every later request must send the token. Lose it and the field must be registered again.
- Tokens are not logged and never appear in Step Functions history.
- Voice-note links expire after 6 hours and the files are deleted after 7 days.
- The only optional detail kept is a district name. Field coordinates are stored to fetch the forecast.
- The API accepts requests only from the one website set in `AllowedOrigin`.

## Limits

- The full loop was run live on AWS only through the labelled replay. The nightly 17:00 schedule has
  not yet fired on a real frost night, so it is untested in real conditions.
- The web app is not hosted yet (Amplify script written, not run). The app also shows sample data
  unless `VITE_API_URL` is set.
- The frost score has been checked only against one month of news reports, with no station data.
- Only mustard and potato, and only the stages in `rules/advice.csv`.
- Forecasts are for a grid cell, not the exact field.
- Anyone can register a field (no sign-up). API throttling reduces abuse but does not stop it.
- No SMS or WhatsApp sending. The app has a WhatsApp share link and no phone number is used.
- Tested end to end on iPhone Safari and desktop Chrome on the live site.
- Screen reader support has not been checked.

## FAQ

**How does a farmer get it?** A village volunteer registers fields on one phone, forwards the Hindi
voice note to the village WhatsApp group, and records what each farmer did and the morning damage
answer after asking in the group or by phone. A farmer with a smartphone can open their own field link
and reply directly. No phone numbers are collected.

**How accurate is it?** On the January 2023 replay it warned at the start of the frost spell and
missed the last nights of it. The thresholds were fixed before testing and were not changed after.
See "Replay: January 2023" above for the numbers and what we could not check.

**Why not Meghdoot?** Meghdoot gives district-level advisories. Paala is for one field and one crop
stage, sent the evening before, and complements it. We have not compared the two on real farms.

## Run locally

```powershell
python -m pip install -r requirements-dev.txt
python -m pytest -q
python backend/replay.py          # also writes frontend/public/replay.json

cd frontend
npm install
"VITE_MOCK=1" | Set-Content .env.local   # sample data, no backend needed
npm run dev
npm test
npm run build
```

Open `http://localhost:5173/#/demo` to step through one frost night. Set `VITE_API_URL` instead of
`VITE_MOCK` to use a deployed API. Deploy steps are in `DEPLOY.md`.

## Layout

- `backend/` Lambdas, frost score, replay. `template.yaml` is the AWS SAM stack.
- `rules/advice.csv` all advice text. `backend/rules/advice.csv` is the copy that gets shipped.
- `data/` January 2023 weather and the news-reported frost window.
- `frontend/` React + Vite + Tailwind app and landing page.
- `scripts/seed_demo.py` registers three demo fields after deploy.
- `NOTES.md` status and open problems.

## Tools

AI tools used: Claude Code (as a coding assistant in the terminal, which wrote much of the code under my direction) and Claude (for planning, reviews and editing the demo video). I chose the problem and the users, set the rules and safety limits, checked the advice sources and replay data, and tested and deployed the app myself.
