# Paala: frost warnings for farmers

## Problem

A frost night can destroy a mustard or potato crop. Farmers often get a general warning late, or
in a form they cannot act on for their own crop and stage. Mustard can get light irrigation on a
frost night, but not while flowering.

## Who it is for

Farmers in north India growing mustard or potato who prefer a Hindi voice message.

## What it does

1. The farmer registers a field once: crop and growth stage.
2. Every day at 17:00 India time, Paala fetches the forecast for the field and scores frost risk
   from 0 to 100 using minimum temperature, cloud cover, wind and dew point.
3. On medium or high risk, a Hindi voice note is made.
4. The volunteer records what the farmer did (Irrigated, Covered or Skipped).
5. With no reply by 21:00, Paala sends a reminder. At 06:30 it asks for the damage answer.

All advice text comes from one table (`rules/advice.csv`), with a source for each row. Mustard rows cite a PAU advisory (via Krishi Jagran). Potato rows cite ICAR Indian Farming (CPRI scientists, 2014), worded as hedged as its abstract.

## How it uses AWS (ap-south-1, Mumbai)

- EventBridge Scheduler starts the 17:00 check.
- Lambda runs the checks, registration and replies.
- Step Functions runs one workflow per field per night. It waits for the reply, sends the 21:00
  reminder, then waits until 06:30.
- Polly makes the Hindi voice note.
- DynamoDB holds fields and alerts. No phone numbers are stored, only a hash of each field's secret token.
- API Gateway fronts the backend. Amplify hosts the web app at https://master.db4ml7uvfcm9i.amplifyapp.com.

## Replay results and limits

I ran the score on real January 2023 weather (Open-Meteo reanalysis) for Jalandhar (potato),
Hanumangarh and Bharatpur (mustard), and compared it with a 16-21 Jan frost window from news
reports. There is no station data.

- The score warned when the frost spell began (16-18 Jan) in all three districts.
- It went quiet for 19-21 Jan everywhere. The news gives a window, not night-by-night dates, so we
  cannot tell real misses from nights after the frost ended.
- It warned on 2 to 6 nights per district outside the window, not proven false
  alarms: news covers only reported damage.
- Bharatpur's evidence is weak (a photo caption only).
- Thresholds were fixed before the replay and not changed after.
- Reanalysis is smooth, so it probably undercounts frost.

The full loop ran live on AWS in a labelled replay of 16 Jan 2023 (shortened waits).
The nightly 17:00 run has not yet fired on a real frost night. The Hindi text needs a native
speaker's review.

## What is next

- Read the full potato article; check the mustard pod advice.
- Compare against station data and archived forecasts.
- Let the 17:00 schedule run through a real frost night.
- Push alerts (today the app fetches them).

## FAQ

**How does a farmer get it?** A village volunteer registers fields, forwards the Hindi voice note to
the village WhatsApp group, and records each farmer's reply and the morning damage answer after
asking in the group or by phone. A farmer with a smartphone can reply from their own link.

**How accurate is it?** On the January 2023 replay it warned at the start of the frost spell and
missed the last nights. Thresholds were fixed before testing.

**Why not Meghdoot?** Meghdoot gives district advisories. Paala covers one field and one crop
stage, the evening before, and complements it.

## Tools

AI tools used: Claude Code (as a coding assistant in the terminal, which wrote much of the code under my direction) and Claude (for planning, reviews and editing the demo video). I chose the problem and the users, set the rules and safety limits, checked the advice sources and replay data, and tested and deployed the app myself.
