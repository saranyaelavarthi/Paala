# Deploy (nothing here has been run)

Run each step yourself, in order, in Windows PowerShell. Folder: `C:\Users\sridh\code\paala`.
Region for everything: `ap-south-1` (Mumbai).

## 0. Before you start

```powershell
cd C:\Users\sridh\code\paala
aws sts get-caller-identity      # shows which AWS account you are in; check it is the right one
python -m pytest -q
cd frontend; npm install; npm test; npm run build; cd ..
```

## 1. Deploy the backend

```powershell
sam validate --lint
sam build
sam deploy --guided
```

Answers for `sam deploy --guided`:

| Question | Answer |
|---|---|
| Stack Name | `paala` |
| AWS Region | `ap-south-1` |
| Parameter PollyVoice | `Kajal` (press Enter) |
| Parameter PollyEngine | `neural` (press Enter) |
| Parameter AllowedOrigin | press Enter for now (`http://localhost:5173`); you set it in step 4 |
| Confirm changes before deploy | `Y` (you can read the change set first) |
| Allow SAM CLI IAM role creation | `Y` |
| Disable rollback | `N` |
| Save arguments to samconfig.toml | `Y` |

Later deploys: `sam build; sam deploy`.

## 2. Find the API URL

At the end of the deploy, the `Outputs` table shows `ApiUrl`. To see it again:

```powershell
aws cloudformation describe-stacks --stack-name paala --region ap-south-1 --query "Stacks[0].Outputs"
```

It looks like `https://<id>.execute-api.ap-south-1.amazonaws.com/prod`. Copy the `ApiUrl` value (no slash at the end).

## 3. Build the frontend against the API

```powershell
cd frontend
Set-Content -Path .env.production.local -Value "VITE_API_URL=<ApiUrl value>"
npm run build
cd ..
```

`.env.production.local` stays on your machine and is not committed. Leave `VITE_MOCK` unset.
With no `VITE_API_URL` the app shows sample data.

## 4. Host on Amplify and allow its URL

1. AWS console, region Asia Pacific (Mumbai), then Amplify, "Create new app", "GitHub", pick the repo and branch.
2. It is a monorepo: tick "My app is a monorepo" and set the app root to `frontend`.
3. Build settings: build command `npm run build`, output folder `dist`.
4. Under Environment variables add `VITE_API_URL` = the `ApiUrl` value. Save and deploy.
5. Copy the Amplify URL (`https://main.<id>.amplifyapp.com`). The app uses hash routes, so no rewrite rules are needed.
6. Let the API accept that site (otherwise the browser blocks the calls):

```powershell
sam deploy --parameter-overrides AllowedOrigin=https://main.<id>.amplifyapp.com
```

Use the exact URL, with no slash at the end. `sam deploy` asks to confirm the change set, then answer `y`.

## 5. Create the demo fields

```powershell
$env:VITE_API_URL = "<ApiUrl value>"
python scripts\seed_demo.py --dry-run     # prints what would be sent
python scripts\seed_demo.py               # registers 1 potato + 2 mustard fields
```

It prints a `field_id` and `token` for each field. The token is shown once and is the farmer's private key. Open
`<Amplify URL>/#/app/field/<field_id>?t=<token>` on a phone to save the field there.

## 6. Check it works

- `#/demo` on the Amplify URL walks through one night with sample data.
- Wait for 17:00 IST or start the state machine by hand in the Step Functions console.
- First deploy checks: Polly voice `Kajal` (neural) works for hi-IN, and the reply function may call `states:SendTaskSuccess`.

## Off switch and clean-up scripts

Run these yourself from `C:\Users\sridh\code\paala`. Nothing runs them for you.

| Script | What it does |
|---|---|
| `.\scripts\paala-off.ps1` | Redeploys with `ScheduleState=DISABLED`. The 17:00 daily check stops. No data is deleted. |
| `.\scripts\paala-on.ps1` | Redeploys with `ScheduleState=ENABLED`, so the 17:00 check runs again. Add `-AllowedOrigin https://your-site` once you have a real site URL. |
| `.\scripts\paala-remove-all.ps1` | Prints a warning, then runs `sam delete` for stack `paala` in ap-south-1. This removes the tables (all fields and alerts), the voice-note bucket and every function. It cannot be undone. |

When it is OFF, nothing runs on its own. The API still answers if someone calls it, but no check, no
voice note and no Step Functions run starts. The only cost is a few KB of stored data in DynamoDB and S3.
A night that already started before you switched OFF still finishes: each wait has a time limit and the
longest ends at 06:30 the next morning.

## Clean up after the hackathon

```powershell
sam delete --stack-name paala --region ap-south-1
```

Delete the Amplify app in the console too. The audio bucket must be emptied first if `sam delete` complains.

## Before showing farmers

- Replace every `source: TO VERIFY` in `rules/advice.csv` (potato rows), then copy it to `backend/rules/advice.csv`.
- Have a Hindi speaker read the advice rows and `frontend/src/i18n/hi.json`.
