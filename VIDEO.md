# Demo video script (2 min 50 s)

Total 170 s. The brief gave no separate time for the replay step, so the replay tap sits at the
start of the 35 s voice-note part (about 10 s replay, 25 s voice note). Say "replay" out loud and
keep the REPLAY label in view the whole time.

Before recording: open the app on a phone (or phone-sized window) with a fresh field, have the AWS
console open in ap-south-1 with four tabs ready (Step Functions, S3, DynamoDB, EventBridge Scheduler),
and use the Hindi screens. Do not show tokens, demo links or account IDs.

| Time | Part | On screen | Spoken line |
|---|---|---|---|
| 0:00-0:20 | Problem (20 s) | Photo or title card: frost on a mustard field. Then the plain title "Paala". | "Frost can wipe out a mustard or potato crop in one night. Farmers often get a general weather warning too late, or not in a form they can act on. Paala tells a farmer what to do for their own field, in Hindi, by voice." |
| 0:20-0:35 | Landing page (15 s) | Landing page hero: dusk-to-dawn animation. Scroll to the notification cards, then to the "Built on AWS" and Limits sections. | "This is Paala. It runs on AWS in Mumbai. Every piece of advice comes from a source table, never invented. The limits are written on the page." |
| 0:35-1:00 | Register a field on phone (25 s) | Phone view, Hindi. Pick crop (mustard), stage (flowering), optional district, tap register. Show the token screen briefly (blur or do not linger). | "A farmer registers a field once: crop and growth stage. No phone number is asked for. The app keeps a secret token on the phone, and the server keeps only its hash." |
| 1:00-1:35 | Replay and Hindi voice note (35 s) | Tap "Replay a real frost night". Show the REPLAY badge and the line "Real weather from 16 Jan 2023. Not tonight's forecast." Alert card appears: risk Medium (68/100). Press play on the Hindi voice note. | "I can't make frost happen on demand, so this is a replay of real weather from 16 January 2023, and it is labelled that way. The score is 68, medium. This is the voice note. It says: on that night the advice would have been not to irrigate the flowering mustard." |
| 1:35-1:45 | Tap Covered (10 s) | Tap "Covered". Show the confirmation. | "The farmer taps what they did: irrigated, covered, or skipped." |
| 1:45-2:25 | Show AWS (40 s) | 1. Step Functions: the execution graph, SendAlert done, waiting steps (about 10 s). 2. S3: the mp3 in the audio bucket (about 10 s). 3. DynamoDB: the field and alert items, with the reply saved (about 10 s). 4. EventBridge Scheduler: the 17:00 Asia/Kolkata schedule (about 10 s). | "Behind the app: Step Functions runs one workflow per field per night. It waits for the reply, sends a reminder at 21:00 if there is none, then waits for the 06:30 morning check. Polly made this mp3, stored in S3. DynamoDB holds the field and the alert. And EventBridge starts the check at 17:00 every day." |
| 2:25-2:45 | Replay table and honesty notes (20 s) | Replay table on the landing page (Jalandhar, Hanumangarh, Bharatpur). Highlight the "window nights with no warning" column and the limits text. | "We checked the score against January 2023 news reports. It warned when the frost began, then went quiet on 19 to 21 January. We can't tell if those were misses. There is no station data, and we did not change the thresholds after seeing the results. The 17:00 run has not yet fired on a real frost night." |
| 2:45-2:50 | Close (5 s) | Title card: "Paala" and the repository or site name. | "Paala: a frost warning a farmer can hear and act on." |

## Checks before you record

- The replay has 3 uses per field per day. Use a fresh field so you are not locked out mid-take.
- The reminder and morning step of a replay fire after 15 and 35 minutes. Show the graph with those
  states waiting, or record a second take later. Do not say they already ran if they have not.
- The Hindi voice note and Hindi text are a first draft. Have a native speaker check `HINDI_REVIEW.md`
  before you publish the video.
- Do not say Amplify hosts the app unless you have deployed it.
