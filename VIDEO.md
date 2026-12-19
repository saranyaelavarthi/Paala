# Demo video script (2 min 50 s)

Total 170 s in four parts: 0:00-0:20, 0:20-1:30, 1:30-2:20, 2:20-2:50.

Before recording:
- Open https://master.db4ml7uvfcm9i.amplifyapp.com on a phone (or a phone-sized window). Use the Hindi screens.
- Use a **fresh field**. A field allows 3 replays a day, so do not use one that already has takes on it.
- Have the AWS console open in ap-south-1 with five tabs ready: EventBridge Scheduler, Step Functions, S3, DynamoDB, Amplify.
- Do not show tokens, private links or the account ID.
- The Hindi text and voice note are a first draft. Have a native speaker check `HINDI_REVIEW.md` before you publish.

## 0:00-0:20 The farmer and the frost night (20 s)

**On screen:** a photo or title card of frost on a mustard field (0:00-0:08). Then a split card with two lines: "Mustard, flowering: do NOT irrigate" and "Potato: irrigate (furrow)" (0:08-0:16). Then the plain title "Paala" (0:16-0:20).

**Say:**
"On one frost night, a farmer needs to know what to do for their own crop. The right action depends on the crop and its stage. Flowering mustard should not be irrigated, but potato can be irrigated on the same night. A general weather warning does not tell them that. Paala does, in Hindi, by voice."

## 0:20-1:30 The live site on a phone (70 s)

**0:20-0:30 Open the site.**
On screen: the landing page on the phone, hero night scene for a moment, then tap **Open app**.
Say: "This is Paala, live on the web. A village volunteer uses it on one phone for many farmers."

**0:30-0:50 Register.**
On screen: tap Add field. Pick Mustard, stage Flowering, optional district, tap Register. Show the private link screen for a second, do not linger.
Say: "I register a field once: crop and growth stage. No phone number is asked for. The phone keeps a secret token, and the server keeps only a hash of it."

**0:50-1:10 Replay and the voice note.**
On screen: tap **Replay a real frost night**. Hold on the alert when it appears: the REPLAY badge, the line "Real weather from 16 Jan 2023. Not tonight's forecast", risk Medium. Press play on the Hindi voice note.
Say: "I cannot make frost happen on demand, so this is a replay of real weather from 16 January 2023. It is labelled REPLAY everywhere. The risk is medium. Here is the Hindi voice note. It tells the farmer not to irrigate the flowering mustard."
(Let the voice note play for about 8 seconds. It is the proof.)

**1:10-1:20 Tap a reply.**
On screen: tap **Covered**. Show "You replied: Covered".
Say: "The farmer taps what they did: irrigated, covered, or skipped."

**1:20-1:30 Share.**
On screen: tap **Share on WhatsApp**. Show the WhatsApp share screen with the Hindi text and the short source name. Go back.
Say: "And the volunteer forwards this to the village WhatsApp group. Paala itself never sends WhatsApp messages or SMS."

## 1:30-2:20 AWS console proof (50 s)

**1:30-1:40 EventBridge.**
On screen: EventBridge Scheduler, the Paala schedule: cron at 17:00, time zone Asia/Kolkata, state ENABLED.
Say: "Every day at 17:00 India time, EventBridge starts the frost check."

**1:40-1:55 Step Functions.**
On screen: the execution of this replay, graph view. SendAlert green, then the waiting state for the reminder.
Say: "Each field gets one Step Functions run per night. This is the run for the replay I just tapped. It sent the alert, and now it is waiting for the reply, then the reminder, then the morning check. A Lambda cannot wait that long, so Step Functions does."
(For a replay the waits are short: 15 minutes for the reminder, 35 for the morning step. Real nights use 21:00 and 06:30. Do not say they already ran if they have not.)

**1:55-2:03 S3.**
On screen: the audio bucket, the mp3 for this field. Do not open the link.
Say: "Polly made this Hindi voice note. It is stored in S3, private, and deleted after seven days."

**2:03-2:12 DynamoDB.**
On screen: the alerts table, the item for this field with the reply "covered". Do not show the token hash.
Say: "DynamoDB holds the field and the alert, with the reply saved. No phone numbers."

**2:12-2:20 Amplify.**
On screen: the Amplify app, the master branch, the deployed build, the live URL.
Say: "And Amplify hosts the web app you saw at the start."

## 2:20-2:50 Replay results, limits and close (30 s)

**On screen:** the replay section of the landing page: the three district charts. Point at the nights with no warning (19-21 Jan). Then the Limits section. End on the title card "Paala" with the live link.

**Say:**
"We checked the score against January 2023 news reports. It warned when the frost began, then went quiet on 19 to 21 January. We cannot tell if those were misses, because there is no station data. We did not change the thresholds. The 17:00 run has not yet fired on a real frost night, and the Hindi needs a native speaker. Paala: a frost warning a farmer can hear and act on."

## Checks before you record

- Say "replay" out loud and keep the REPLAY label in view the whole time.
- Time it: each spoken block is written to fit its slot at a normal pace (about 2.5 words a second). Read it aloud once and trim if you run long.
- Do not claim a real frost night has been handled. Only the replay has run.
