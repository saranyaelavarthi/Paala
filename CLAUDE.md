# Paala - frost warnings for farmers (Winter Hacks, Dec 17-20 2026)

## Product (build ONLY this loop)
register field (crop + stage) -> 17:00 EventBridge check -> frost score
(min temp, cloud cover, wind, dew point) -> advice from rules/advice.csv ->
Hindi voice note (Polly, hi-IN) -> farmer taps Irrigated / Covered / Skipped ->
21:00 reminder if no reply -> 06:30 morning damage check (Step Functions waits).

## Stack
- Backend: Python 3.12, AWS SAM, region ap-south-1.
- AWS: EventBridge Scheduler, Lambda, Step Functions, DynamoDB, Polly, S3, API Gateway, Amplify.
- Frontend: React + Vite + Tailwind. Hindi farmer screens. Landing hero = dusk-to-dawn night scene.
- Weather: Open-Meteo forecast + historical API.

## Rules
- Advice comes ONLY from rules/advice.csv (crop, stage, advice_hi, advice_en, source_url). Never invent farming advice.
- Mustard: seedling, vegetative and pod = light irrigation on frost nights; flowering = do NOT irrigate (source: PAU bulletin via Krishi Jagran). No smoke advice. Potato: furrow irrigation, wording from ICAR; source_url still TO VERIFY.
- Replay: backend/replay.py runs the scoring on data/jan2023 and reports hits, misses and false alarms honestly. Never tune thresholds to hide misses.
- Write pytest tests for every backend module and run them after each change.
- Small commits with clear technical messages. No AI or tool mentions in commits or code comments.
- Never read or print .env files or AWS credentials. Never commit secrets.
- Ask before: sam deploy, any aws command that creates or deletes resources, git push.
- Explain non-obvious code in plain words when asked; the author must understand every part.