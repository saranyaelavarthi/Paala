# Deploy (not done yet)

Nothing here has been run. Run each step yourself, in order.

## Backend (region ap-south-1)

```
python -m pytest -q
sam validate --lint
sam build
sam deploy --guided      # first time; later: sam deploy
```

After deploy, note the API URL from the stack outputs (stage `prod`).
Check on first deploy: Polly voice `Kajal` (neural) for hi-IN, and `states:SendTaskSuccess` permission.

## Frontend

```
cd frontend
npm install
npm test
echo VITE_API_URL=https://<api-id>.execute-api.ap-south-1.amazonaws.com/prod > .env.production.local
npm run build
```

Host `frontend/dist` on Amplify (manual deploy, or connect the repo with app root `frontend`,
build command `npm run build`, output `dist`). Set `VITE_API_URL` as an Amplify environment variable.
The app uses hash routes, so no rewrite rules are needed. The API already allows any origin (CORS `*`).

Leave `VITE_MOCK` unset in production. With no `VITE_API_URL`, the app shows demo data.

## Before showing farmers

- Replace every `source: TO VERIFY` in `rules/advice.csv`, then copy it to `backend/rules/advice.csv`.
- Have a Hindi speaker read the advice rows and `frontend/src/i18n/hi.json`.
- The morning-check answer is only kept on the phone until a backend endpoint exists.
