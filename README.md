# Paala

Frost warnings for farmers growing mustard and potato. Each farmer registers a field once.
Every evening Paala checks the forecast for that field and, if frost is likely, sends advice
as a Hindi voice note. The farmer taps what they did, and the next morning Paala asks if the
crop was damaged.

Built for Winter Hacks (Dec 17-20, 2026). **Nothing is deployed yet.** The AWS stack passes
`sam validate --lint` and `sam build`, and the tests fake every AWS call.

## How it works

```mermaid
flowchart LR
  A[Farmer registers field<br/>crop + stage] --> B[17:00 IST<br/>EventBridge Scheduler]
  B --> C[Lambda: Open-Meteo forecast<br/>frost score]
  C -->|medium or high| D[Step Functions run<br/>one per field per night]
  C -->|low| X[No alert]
  D --> E[Advice from rules/advice.csv]
  E --> F[Polly hi-IN voice note<br/>saved in S3]
  F --> G[Farmer taps<br/>Irrigated / Covered / Skipped]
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
| S3 | Voice notes, private, deleted after 30 days |
| API Gateway | The app talks to the backend through it |
| Amplify Hosting | Hosts the React app |

Region: `ap-south-1`. Weather: Open-Meteo forecast and historical APIs.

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
| Mustard: seedling, vegetative, pod | Light irrigation on frost nights | [Krishi Jagran, PAU advisory](https://www.krishijagran.com/agriculture-world/pau-issues-advisory-for-farmers-warns-against-upcoming-cold-wave-week/) | Source given. The PAU text is about crops in general, so check it for the pod stage |
| Mustard: flowering | Do not irrigate | Same PAU advisory | Source given |
| Potato: all four stages | Furrow irrigation | ICAR, Indian Farming, "Frosting Effect on Potato and its management" (candidate, from the abstract only) | **TO VERIFY**: full text not read |

No smoke advice is given because no source covers it.
The Hindi text is a first draft and needs a native speaker.

## Privacy

- No phone numbers are asked for or stored.
- Registering returns a random secret token, shown once. The server keeps only its SHA-256 hash.
  Every later request must send the token. Lose it and the field must be registered again.
- Tokens are not logged and never appear in Step Functions history.
- Voice-note links expire after 6 hours and the files are deleted after 30 days.
- The only optional detail kept is a district name. Field coordinates are stored to fetch the forecast.
- The API accepts requests only from the one website set in `AllowedOrigin`.

## Limits

- Not deployed and not tested on real AWS. Polly voice and one IAM permission need checking on first deploy.
- The frost score has been checked only against one month of news reports, with no station data.
- Only mustard and potato, and only the stages in `rules/advice.csv`.
- Forecasts are for a grid cell, not the exact field.
- Anyone can register a field (no sign-up). API throttling reduces abuse but does not stop it.
- No SMS or WhatsApp sending. The app has a WhatsApp share link and no phone number is used.
- The UI was not checked in a real browser or with a screen reader.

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

Claude Code was used as a coding assistant; design, data, rules and testing decisions are my own.
