# Paala

Frost warnings for farmers (mustard and potato), with a Hindi voice note and a reply loop.

Flow: register field -> 17:00 check -> frost score -> advice from `rules/advice.csv` ->
Hindi voice note (Polly) -> farmer taps Irrigated / Covered / Skipped -> 21:00 reminder ->
06:30 morning check.

## Layout

- `backend/` Python 3.12 Lambdas, frost score, replay. `template.yaml` is the AWS SAM stack.
- `rules/advice.csv` all advice text. Sources are still marked `TO VERIFY`.
- `data/` January 2023 weather and the news-reported frost window.
- `frontend/` React + Vite + Tailwind app and landing page.
- `NOTES.md` status, replay results, open problems.

## Run locally

```
python -m pip install -r requirements-dev.txt
python -m pytest -q
python backend/replay.py        # replay results, also written to frontend/public/replay.json

cd frontend
npm install
echo VITE_MOCK=1 > .env.local   # demo data, no backend needed
npm run dev
npm test
npm run build
```

Set `VITE_API_URL` instead of `VITE_MOCK` to use a deployed API. See `DEPLOY.md`.
Nothing is deployed yet.
