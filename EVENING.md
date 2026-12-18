# Tonight (Fri Dec 18)

No aws, sam deploy or git push command was run today. Everything below needs your OK.

## Commands to approve, in order

1. Host the app (creates an Amplify app and branch, uploads the site):
   `.\scripts\amplify-deploy.ps1` then type `yes`. It prints the app URL.
2. Let the API accept that site and turn the 17:00 schedule on (redeploys the stack):
   `.\scripts\set-allowed-origin.ps1 -Url https://main.<id>.amplifyapp.com` then type `yes`.
   Use the exact URL from step 1, no slash at the end.
3. Push the local commits when you are happy (`git push`). Nothing is pushed yet.

## Check on your phone

- Open the Amplify URL. Switch Hindi and English on every screen.
- Register a field, tap "Replay a real frost night", and check the REPLAY label.
- Play the Hindi voice note. It was fixed for the link host, but not heard in a real browser yet.
- Tap Covered and check it saves.
- Read the Hindi lines in `HINDI_REVIEW.md`, especially the replay past-tense ones.

## Questions for you

1. The README and WRITEUP "Tools" line (Claude Code as a coding assistant): keep, reword or remove?
   It is marked "awaiting approval" in WRITEUP.md. Is "decisions are my own" true for you?
2. Potato `source_url` is still TO VERIFY (ICAR abstract only). Mustard pod uses a general frost source.
3. VIDEO.md has no time slot for the replay step, so I put it inside the 35 s voice-note part. OK?
4. The landing page lists Amplify under AWS, but it is not hosted yet. Fine until step 1, or reword?
5. Is the 17:00 schedule currently on or off? I could not check without an aws command.
   A real run needs it ENABLED (step 2 does that).
6. Replay uses 3 per field per day. Use a new field for the video so you are not locked out.

## Tested today (clean clone, then deleted)

Frontend: `npm ci`, 30 tests, build passed. Backend: fresh venv, 132 tests passed.
`sam validate --lint` and `sam build` passed. Nothing needed fixing.

## Register error and English labels (Dec 18, evening)

What I found, without any aws or sam command:
- The API works from your site. A preflight from `https://master.db4ml7uvfcm9i.amplifyapp.com` returned 200 with
  `Access-Control-Allow-Origin: *`, `Allow-Methods: GET,POST,OPTIONS`, `Allow-Headers: Content-Type,X-Field-Token`.
  The same request body the app sends (`lat, lon, crop, stage, district` for Hanumangarh, mustard, seedling)
  returned 201 with `Access-Control-Allow-Origin` set to your Amplify URL. One real test field was created
  in DynamoDB by this check (I did not print its token).
- The live bundle has the right API URL built in, and its "Crop" and "Stage" labels are capitalised.
- So I could not reproduce the failure. My best explanations:
  1. If you tried before `set-allowed-origin.ps1` finished, the server still allowed only localhost, and the
     browser blocks the reply. The field was created but the app saw "failed". Try again now.
  2. The lowercase "crop" and "stage" and the Hindi dropdown mean the browser (Chrome or Edge) was
     auto-translating the Hindi page into English. That fits "English mode with Hindi in the dropdown". Browser
     translation also rewrites the page and can confuse the app.
- A side effect I noticed: the API's preflight still says `*`. SAM did not redeploy the API stage when only the
  parameter changed. It works, but it does not restrict the origin. Real replies still use your Amplify URL.

Fixed locally (frontend only, backend unchanged):
- `index.html`: `translate="no"` and a `notranslate` meta, so the browser stops auto-translating.
- A failed network call now shows "Could not reach the server" (Hindi and English) instead of the generic message.
  Hindi screens now also show the status number, for example (400), so you can tell what happened.

What you need to do: no `sam deploy`. Only the website must be updated.
- If the Amplify app is connected to GitHub: `git push` rebuilds it (`amplify.yml` is at the repo root).
- If you deployed by zip: rerun `.\scripts\amplify-deploy.ps1`.
Then open the site in a private window, turn off the browser's "Translate" bar, and register again. If it still
fails, open DevTools (F12), Network tab, and tell me the status and any red text for the `fields` request.
I did not run the frontend tests or vite build (blocked on this PC), only `tsc --noEmit` and the 132 backend tests.

Update: replay chart text is now 14 drawing units on a 300 unit wide chart, about 12 px or more on phones from
320 px wide. Check it on your phone. Still no `sam deploy` needed: no backend or template change.
