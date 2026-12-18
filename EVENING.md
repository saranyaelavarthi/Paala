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
