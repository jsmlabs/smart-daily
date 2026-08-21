# SMART Daily 0.7.0

## Start

```powershell
npm install
npm test
npm start
```

Open `http://localhost:3000`.

## Scope

- SMART daily goals with S, M, A, R and T
- Persistent JSON storage
- One-time completion with reflection and immutable completed goals
- Daily summary and completion rate
- Weekly summary and completion rate
- Read-only history of completed SMART goals, grouped by date
- Historical display of SMART fields, status, reflection and completion timestamp

## Tests

`npm test` executes daily summary, weekly summary and history tests.

## 0.5.3 update notes

- The Tagesziele section is filtered to the selected day, so historical completed goals are shown only in Historie.
- The API supports `GET /api/goals?date=YYYY-MM-DD`.
- Release ZIPs no longer contain `data/goals.json` to avoid overwriting local user data during upgrades.
- Before upgrading into a new folder, copy your existing `data/goals.json` from the previous working version.

## 0.5.3

- UI order: Saved goals now appears before History.
- No functional, API, or data-model changes.
- `data/goals.json` is not included in the release ZIP; copy your existing file into `data/goals.json` before testing if you want to retain prior local data.

## 0.5.3 UI order

The current-day goal list is placed directly below the new-goal form, followed by daily summary, weekly summary, and history. No API, data-model, or persistence behavior changed.
