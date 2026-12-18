# Paala: frost warnings for farmers

## Problem

A frost night can destroy a mustard or potato crop. Farmers often get a general weather warning
late, or in a form they cannot act on for their own crop and growth stage. Acting well depends on
the stage. For example, light irrigation on a frost night helps mustard in most stages, but
flowering mustard should not be irrigated.

## Who it is for

Small farmers growing mustard or potato in north India, who prefer Hindi and a voice message to
reading a forecast. The first version covers only those two crops and the stages in the advice table.

## What it does

1. The farmer registers a field once: crop and growth stage. No phone number is asked for.
2. Every day at 17:00 India time, Paala fetches the forecast for the field and scores frost risk
   from 0 to 100 using minimum temperature, cloud cover, wind and dew point.
3. If the risk is medium or high, the farmer gets advice as a Hindi voice note.
4. The farmer taps Irrigated, Covered or Skipped.
5. With no reply by 21:00, Paala sends a reminder. At 06:30 it asks whether the crop was damaged.

All advice text comes from one table (`rules/advice.csv`), with a source for each row. Paala does not
write advice of its own. Potato advice has a source still marked TO VERIFY.

## How it uses AWS (ap-south-1, Mumbai)

- EventBridge Scheduler starts the 17:00 check.
- Lambda runs the frost check, registration, replies and the morning check.
- Step Functions runs one workflow per field per night. It waits for the reply, sends the 21:00
  reminder, then waits until 06:30. A Lambda cannot wait that long.
- Polly (hi-IN) makes the voice note, stored in S3 and shared by an expiring link.
- DynamoDB holds fields and alerts. Only a hash of the field's secret token is stored.
- API Gateway fronts the backend. Amplify is planned for hosting the app; the deploy script is
  written but has not been run.

## Replay results and limits

To test the score, we ran it on real January 2023 weather (Open-Meteo reanalysis) for Jalandhar
(potato), Hanumangarh (mustard) and Bharatpur (mustard), and compared it with a frost window of
16-21 Jan from news reports. There is no station data.

- The score warned when the frost spell began (16-18 Jan) in all three districts.
- It went quiet for 19-21 Jan everywhere. The news gives a window, not night-by-night dates, so we
  cannot tell real misses from nights after the frost ended.
- It also warned on 2 to 6 nights outside the window per district. These are not proven false
  alarms, because news covers only reported damage.
- Bharatpur's evidence is weak (a photo caption only).
- Thresholds were fixed before the replay and not changed after.
- Reanalysis is smooth, so it probably reads warmer than a field and undercounts frost.

The full loop (score, alert, voice note, reply, reminder, morning check) was run live on AWS using
the replay of 16 Jan 2023. Replays are labelled in the app and the voice note and use shortened
waits. The nightly 17:00 run has not yet fired on a real frost night. Hindi text is a first draft
that needs a native speaker. The app has not been checked with a screen reader.

## What is next

- Check the potato source and the mustard pod advice against full texts.
- Have a native Hindi speaker review the text and voice notes.
- Compare against station or KVK observations, and score with archived forecasts.
- Host the app and let the 17:00 schedule run through a real frost night.
- Push alerts to the farmer. Today the app fetches them when opened.

## Tools

Claude Code was used as a coding assistant; design, data, rules and testing decisions are my own. (awaiting approval)
