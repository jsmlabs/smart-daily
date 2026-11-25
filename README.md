# SMART Daily

**Define small daily goals. Execute deliberately. Evaluate objectively.**

SMART Daily is a local, single-user web application for planning and evaluating up to three SMART goals per day. It combines acceptance criteria, immutable completion records and daily, weekly and pilot evaluations without requiring a database or cloud account.

**Version:** 1.1.1 · **Runtime:** Node.js 22+ · **Interface:** German (de-CH)

## Quick start

Requires [Node.js](https://nodejs.org/) 22 or newer, npm and a modern browser.

```sh
git clone https://github.com/jsmlabs/smart-daily.git
cd smart-daily
npm ci
npm test
npm start
```

Open **<http://127.0.0.1:3000>**. Stop the server with `Ctrl+C`. No external runtime service is required. The repository is private; cloning requires access.

## Workflow

| Step | What to do |
| --- | --- |
| 1. Plan | Select a workday and define a maximum of three goals using all five SMART criteria. |
| 2. Specify | For software goals, define at least one acceptance test before implementation. Tests are optional for general goals. |
| 3. Execute | Work towards the goal and its defined acceptance criteria. |
| 4. Evaluate | Rate each acceptance test and close the goal as reached, partially reached or not reached. |
| 5. Review | Optionally rate planning quality, close the workday and review weekly or pilot results. |

SMART fields: **S** (Spezifisch), **M** (Messbar), **A** (Attraktiv), **R** (Realistisch), **T** (Terminiert). An acceptance test consists of initial state, action and expected result.

### Application views

| View | Purpose |
| --- | --- |
| Heute | Daily progress, saved goals, full-width goal form and day closure. |
| Woche | ISO calendar week, daily results and aggregated weighted completion. |
| Pilot | Date-range metrics, two-week comparison and qualitative review. |
| Historie | Read-only completed goals, test results, reflections and planning quality. |
| Info | Application version and local storage information. |

The daily form has no Markdown toolbar or live preview. Saved text supports a small, escaped Markdown subset, including emphasis, lists, code and HTTP(S) links. Form drafts survive collapsing and changing views, but not a browser reload.

## Business rules

- Every goal requires a valid date, title (up to 160 characters), goal type and all SMART fields. The deadline cannot be dated before the goal.
- A goal starts as `Geplant`. Completion is irreversible; `Erreicht` requires all defined acceptance tests to pass. Failed tests allow `Teilweise erreicht` or `Nicht erreicht`.
- Planning quality can be rated once after completion. Historical goal content cannot be edited or deleted through the API.
- A day can be closed only when it has at least one goal and no planned goals. Closed days cannot accept new goals.
- A final pilot review requires a 14-day period, an end date that has been reached, at least one assessed goal and no remaining planned goals. Final reviews cannot be changed; underlying days are not automatically frozen.

### Evaluation metrics

| Metric | Calculation |
| --- | --- |
| Daily / weekly completion | `(reached + 0.5 × partially reached) / assessed goals × 100` |
| Pilot achievement | `reached / assessed goals × 100` |
| Pilot usage | `used weekdays / weekdays in period × 100` |

Assessed goals exclude `Geplant`. Weekly completion uses all assessed goals in the week, not the mean of daily percentages. Percentages are rounded to whole numbers; the backend returns zero when the denominator is zero. Weekdays are Monday–Friday, without public-holiday adjustments.

## Architecture

```text
Browser (HTML / CSS / JavaScript)
            │ HTTP / JSON
       Express server
            │
   Validation & domain logic (lib/)
            │
   Serialized mutations + atomic writes
            │
      Local JSON + rolling backups
```

```text
smart-daily/
├── lib/             Domain rules, validation, summaries and persistence
├── public/          German UI, styling and safe Markdown renderer
├── tests/           Unit, HTTP, persistence and browser regression suites
├── server.js        Express entry point and API routes
├── package.json     Runtime metadata and commands
├── package-lock.json
├── README.md
└── RELEASE-NOTES.md
```

One direct runtime dependency: Express. No build step, frontend framework or external database.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP listening port (`0` selects a free port). |
| `HOST` | `127.0.0.1` | Listening interface; keep loopback for local use. |
| `SMART_DAILY_DATA_DIR` | `<project>/data` | Absolute or relative local data directory. |

PowerShell example:

```powershell
$env:PORT = '3100'
$env:SMART_DAILY_DATA_DIR = 'C:\SMART-Daily\data'
npm start
```

Environment variables are read from the process; `.env` files are not automatically loaded.

## Local data and recovery

| File | Contents |
| --- | --- |
| `data/goals.json` | Goals, acceptance tests and completion metadata |
| `data/day-closures.json` | Workday closure records |
| `data/pilot-reviews.json` | Qualitative pilot reviews |
| `data/backups/` | Previous persisted version of each modified JSON file |

Data is created locally as needed and is excluded from Git. Mutations are serialized within one server process; writes use uniquely named temporary files and atomic replacement. The previous file is retained before replacement. A corrupt primary file, or a missing primary with an existing backup, is not silently reset.

**Upgrade:** Stop the server, copy the entire configured data directory to a safe location, update the source (`git pull --ff-only origin main` in an existing clean checkout), run `npm ci` and `npm test`, then restart. No data migration is required for 1.1.x.

**Recovery:** Stop the server, keep copies of both the current primary and backup, inspect the backup as valid JSON, then copy the selected backup over its corresponding primary file. Restart only after verifying the restored file. A rolling local backup is not a replacement for separate backups. Never run multiple server processes against the same data directory.

## API reference

The API is local JSON over HTTP. POST requests require `Content-Type: application/json` and a JSON object. Date inputs use `YYYY-MM-DD`, week inputs `YYYY-Www`, and deadline inputs include a time.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/goals?date=YYYY-MM-DD` | Goals for a day (omit date for all goals) |
| POST | `/api/goals` | Create a goal |
| POST | `/api/goals/:id/complete` | Complete a goal |
| POST | `/api/goals/:id/planning-quality` | Save planning quality |
| GET | `/api/daily-summary?date=…` | Daily evaluation |
| GET | `/api/weekly-summary?week=…` | Weekly evaluation |
| GET / POST | `/api/day-closure` | Read closure by date / close a day |
| GET | `/api/pilot-summary?startDate=…&endDate=…` | Pilot metrics |
| GET / POST | `/api/pilot-review` | Read review by range / save review |
| GET | `/api/history` | Completed goals grouped by date |

Validation errors use HTTP 400; conflicting state uses 409. Unknown resources return 404, unsupported media types 415, oversized payloads 413 and blocked local-access requests 403. Error responses contain an `error` string and optionally field-specific details.

## Development and verification

```sh
npm test
npm audit --omit=dev
```

`npm test` runs 21 regression scripts, including real HTTP requests, concurrent writes, validation, frontend state and a restart lifecycle. Tests use isolated temporary data, not personal goals.

Optional Chromium checks (Python and Playwright are test-only):

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/ui-browser.py
python tests/frontend-browser.py
```

`ui-browser.py` loads actual assets with synthetic API responses. `frontend-browser.py` exercises browser-to-server HTTP. `CHROMIUM_PATH` can select an installed Chromium executable. See [release notes](RELEASE-NOTES.md) for the actual verification results and outstanding checks.

## Security and scope

SMART Daily is designed for a trusted local user. Default loopback access checks reject arbitrary Host headers, cross-origin API requests with an Origin header are denied, and API responses are marked non-cacheable. These protections complement input validation; they are not authentication. The service does not support untrusted network exposure, multi-user isolation or multi-process storage. A manually configured non-loopback `HOST` bypasses the default loopback Host restriction and must not be used as a public deployment. Do not commit personal records or credentials.

No automatic tagging, release publication or release-policy automation is configured on `main`.

## Release history

- **1.1.1** — repository documentation, local request hardening, title validation and private-file exclusion.
- **1.1.0** — reliability update: serialized persistence, backend and frontend validation, responsive daily workflow and regression coverage; follow-up UI fix restores full-width sections and removes input previews.
- **1.0.1 and earlier** — SMART workflows, acceptance tests, historical integrity, daily limits, planning quality and pilot evaluation.

Detailed historical commits remain available in [Git history](https://github.com/jsmlabs/smart-daily/commits/main/).
