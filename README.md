# SMART Daily 1.1.0

SMART Daily is a lightweight local web application for defining, completing and evaluating a small number of daily SMART goals.

The application follows the workflow:

**Define -> Execute -> Complete -> Evaluate -> Review**

Software-related daily goals are intended to be defined together with concrete acceptance tests before implementation.

## Features

### SMART goal definition

- Create daily goals with all five SMART fields:
  - S - Spezifisch
  - M - Messbar
  - A - Attraktiv
  - R - Realistisch
  - T - Terminiert
- Date and deadline for every goal
- New goals start with status `Geplant`
- Required-field validation
- Empty values and whitespace-only values are rejected
- Validation errors are shown directly in the form
- Existing valid input remains available after a validation error

### Acceptance tests per goal

SMART Daily supports optional acceptance tests to be defined before implementation. Each test stores:

- initial state (`Ausgangszustand`)
- action (`Aktion`)
- expected result (`Erwartetes Ergebnis`)

During goal completion, every stored acceptance test must be rated as passed or failed. A goal with acceptance tests can only be completed as `Erreicht` when all tests passed. `Teilweise erreicht` and `Nicht erreicht` remain available when one or more tests fail. Existing goals without acceptance tests remain compatible. Completed goals show their stored acceptance tests and final results in history.

### Goal completion

A planned goal can be completed once as:

- `Erreicht`
- `Teilweise erreicht`
- `Nicht erreicht`

Completed goals are immutable. A reflection can be stored for deviations and the completion timestamp is retained.

### Historical integrity

Version 0.12.0 hardened the read-only historical state of completed goals:

- completed goals cannot be completed a second time
- direct `PUT`, `PATCH` or `DELETE` attempts against a completed goal are rejected server-side
- SMART fields, acceptance tests, status, reflection and completion metadata are protected historical fields
- the planning-quality endpoint only accepts its two intended fields and rejects attempts to smuggle historical field changes in the same request
- the protection applies to `Erreicht`, `Teilweise erreicht` and `Nicht erreicht` goals
- historical goals remain fully readable
- planning quality remains the explicitly allowed post-completion reflection

No new persistence file is introduced.

### Daily workflow order

Version 0.12.1 aligns the main page with the actual end-of-day workflow: the selected day's saved goals are shown before the day-closure panel. This keeps the sequence reviewable as `Tagesfortschritt -> Tagesziele -> Tagesabschluss` without changing any underlying business logic.

### Daily evaluation

The daily summary shows:

- number of goals
- planned goals
- reached goals
- partially reached goals
- not reached goals
- daily completion rate

Weighting:

- Erreicht = 100 %
- Teilweise erreicht = 50 %
- Nicht erreicht = 0 %
- Geplant is excluded from the completion-rate calculation

### Day closure

A selected workday has its own persistent closing state:

- all goals for the selected day are summarized
- reached, partially reached, not reached and planned goals are counted
- a day with no goals cannot be closed
- a day with at least one planned goal cannot be closed
- once all goals are evaluated, the day can be closed
- the closing timestamp is stored persistently
- an already closed day cannot be closed a second time
- new goals cannot be added to a closed day

The day closure does not change any existing goal status.

### Weekly evaluation

The weekly summary groups goals from Monday through Sunday and shows:

- daily goal/status counts
- daily completion rates
- overall weekly counts
- weekly completion rate

The weekly rate is calculated from all completed goals in the selected week rather than from the average of the individual daily percentages.

### History

Completed goals are available in a read-only history:

- grouped by date
- newest dates first
- multiple goals per day supported
- complete SMART fields displayed
- final status displayed
- reflection displayed when available
- completion timestamp displayed
- historical goals cannot be edited

### Pilot evaluation

A freely selectable pilot period can be evaluated using the stored goal data.

The pilot summary shows:

- total goals
- reached goals
- partially reached goals
- not reached goals
- planned goals
- used calendar days
- planned workdays
- used workdays
- achievement rate
- usage rate

Achievement rate:

```text
reached goals / all completed goals * 100
```

Planned goals are excluded from the achievement rate.

Usage rate:

```text
used workdays / planned workdays * 100
```

For version 0.8.0, planned workdays are Monday through Friday. Public holidays are not detected automatically.

### Pilot review

A pilot period can additionally store a qualitative closing review:

- Did SMART Daily improve daily structure?
- Did SMART Daily improve traceability?
- Short pilot conclusion

The review is stored per exact start/end date range. Re-saving the same period updates the existing review instead of creating a duplicate.


### Planning quality

After a goal has been completed, its original planning can be rated manually as:

- `Gut`
- `Teilweise passend`
- `Schlecht`

An optional reason can be stored. The rating is persisted on the goal, shown in the history and cannot be changed after it has been saved. Existing goals without a planning-quality rating remain compatible.


## Requirements

- Node.js
- npm

No database or additional external service is required.

## Installation and start

From the project directory:

```powershell
npm install
npm test
npm start
```

Then open:

```text
http://127.0.0.1:3000
```

## Tests

Run the complete automated test suite with:

```powershell
npm test
```

Version 0.12.0 executes these test groups:

- Daily summary tests
- Weekly summary tests
- History tests
- Goals filtering/API tests
- Goal validation tests
- Pilot summary tests
- Pilot review tests
- Acceptance tests
- Day closure tests
- Planning quality tests
- Historical integrity tests

A successful run reports `PASS` for all eleven groups.

## Local data and persistence

SMART Daily stores local user data in the `data` directory.

Current persistent files:

```text
data/goals.json
data/pilot-reviews.json
data/day-closures.json
```

These files are intentionally excluded from Git and from release ZIP files because they contain local user state.

If the files do not exist, the application creates them when needed.

### Upgrading to a new release folder

To keep existing local data when moving to a new version, copy the current data files from the previous project directory before starting the new release:

```text
old-version/data/goals.json
-> new-version/data/goals.json

old-version/data/pilot-reviews.json
-> new-version/data/pilot-reviews.json

old-version/data/day-closures.json
-> new-version/data/day-closures.json
```

If `pilot-reviews.json` or `day-closures.json` does not exist yet, no copy is required. The application creates them when needed.

## Project structure

```text
SMART_Daily_0.12.0/
|-- lib/
|   |-- acceptance-tests.js
|   |-- day-closure.js
|   |-- goals.js
|   |-- historical-integrity.js
|   |-- history.js
|   |-- pilot.js
|   |-- pilot-review.js
|   |-- planning-quality.js
|   |-- summary.js
|   `-- validation.js
|-- public/
|   |-- app.js
|   |-- index.html
|   `-- styles.css
|-- tests/
|   |-- acceptance-tests.test.js
|   |-- daily-summary.test.js
|   |-- day-closure.test.js
|   |-- goals-api.test.js
|   |-- historical-integrity.test.js
|   |-- history.test.js
|   |-- pilot-review.test.js
|   |-- pilot-summary.test.js
|   |-- planning-quality.test.js
|   |-- validation.test.js
|   `-- weekly-summary.test.js
|-- .gitignore
|-- package.json
|-- package-lock.json
|-- README.md
`-- server.js
```

The `data` directory is created/used locally for persistent user data and its user-state files are not part of the release archive.

## Version 0.10.0

Version 0.10.0 added a persistent workday closure workflow:

- dedicated day-closure area
- status counts for the selected day
- blocking while goals remain planned
- blocking empty-day closure
- persistent closing timestamp
- duplicate-closing prevention
- protection against adding new goals to a closed day
- automated day-closure tests

## Version 0.11.0

Version 0.11.0 adds manual planning-quality assessment for completed goals:

- ratings `Gut`, `Teilweise passend` and `Schlecht`
- optional reason
- server-side rating validation
- persistent storage on the completed goal
- read-only display after saving
- history display
- backward compatibility for goals without a planning-quality rating
- automated planning-quality tests

Existing daily, weekly, history, pilot, validation, acceptance-test and day-closure behavior remains supported.


## Version 0.13.0

Version 0.13.0 implements the pilot rule of a maximum of three SMART goals per workday:

- The goal form shows a live `0 / 3` to `3 / 3` counter for the selected date.
- The save action is disabled when the daily limit is reached.
- The server independently rejects a fourth goal for the same date with a clear German error message.
- All goal statuses count toward the daily limit because the rule concerns planned daily scope, not completion outcome.
- Changing the selected date recalculates the limit independently for that date.
- Existing historical days with more than three goals remain readable and are never modified or deleted.
- No new persistence file or dependency is introduced.
- A dedicated `Daily goal limit tests` group covers count, per-date isolation, limit state and historical overflow compatibility.

## Version 0.12.0

Version 0.12.0 hardens historical immutability for completed goals:

- completed goals are rejected before any second completion attempt is processed
- direct `PUT`, `PATCH` and `DELETE` requests against completed goals return a clear server-side conflict response
- protected historical fields are centralized in `lib/historical-integrity.js`
- post-completion planning-quality requests reject protected or unsupported extra fields
- planning quality remains the only intended post-completion reflection path
- no new persistence files or dependencies are introduced
- automated historical-integrity tests are included



## Version 0.15.0

Version 0.15.0 closes the two-week pilot loop as a coherent evaluation workflow:

- The pilot summary identifies a standard pilot of exactly 14 inclusive calendar days.
- A standard pilot is split into two non-overlapping seven-day blocks for a direct week-1 / week-2 comparison.
- Existing overall metrics remain visible: goals, completion statuses, achievement rate, usage rate and planning quality.
- The final pilot closure adds a manual overall rating: `Verbessert`, `Teilweise verbessert` or `Nicht verbessert`.
- The final reflection is optional; the software does not infer or invent a success verdict.
- Final closure is server-side restricted to a 14-day pilot and stores a finalization timestamp in the existing `data/pilot-reviews.json` persistence.
- Once finalized, the pilot closure is protected from later overwrite so the historical conclusion remains traceable.
- Existing pre-0.15 pilot reviews remain readable and can be finalized later.
- No new dependency and no new persistence file are introduced.

The selected pilot period continues to survive reloads and server restarts through the existing browser period state.

## Version 0.14.0

Version 0.14.0 extends the existing pilot evaluation with aggregated planning-quality metrics for completed goals:

- counts `Gut`, `Teilweise passend`, `Schlecht` and `Nicht bewertet` separately
- reports the number of rated completed goals
- includes only completed goals inside the selected pilot date range
- excludes planned goals from planning-quality aggregation
- recalculates automatically when the pilot date range changes
- keeps the last valid pilot date range across browser reloads and server restarts using browser-local storage, with a safe fallback to the default range if the stored value is missing or invalid
- leaves all stored planning-quality ratings and historical goals unchanged
- introduces no new persistence file or dependency
- extends the existing pilot-summary automated tests for planning-quality aggregation and backward compatibility


## Version 0.16.0

Version 0.16.0 finalisiert die Informationsarchitektur vor dem geplanten 1.0.0-Release:

- Die bisherige lange Einzelseite ist in die Ansichten `Heute`, `Woche`, `Pilot`, `Historie` und `Info` aufgeteilt.
- Eine horizontale, responsive Hauptnavigation hält den täglichen Arbeitsfluss fokussiert.
- Die Ansicht `Heute` bündelt Tagesfortschritt, Tagesziele, Zielerstellung und Tagesabschluss.
- Wochen- und Pilot-Auswertungen besitzen eigene, klar abgegrenzte Ansichten.
- Historische Ziele werden standardmässig kompakt dargestellt; SMART-Felder, Acceptance Tests, Reflexion und Planungsqualität lassen sich bei Bedarf aufklappen.
- Die UI-Aufteilung ändert keine Geschäfts-, Berechnungs- oder Persistenzlogik und führt keine neue Dependency ein.


## Version 0.17.0

Version 0.17.0 closes the final functional concept gap before 1.0.0:

- New goals explicitly distinguish between `Allgemeines Tagesziel` and `Softwareziel`.
- Software goals require at least one complete Acceptance Test before they can be saved.
- The requirement is enforced in both the UI and server-side validation.
- General daily goals keep Acceptance Tests optional.
- Existing historical goals without a goal type remain fully readable and unchanged.
- Goal type is shown for newly created goals in the daily view and history.
- No new persistence file or external dependency is introduced.


## Version 1.0.0

Version 1.0.0 marks the completed concept-compliant baseline of SMART Daily.

- All defined SMART Daily concept requirements were accepted.
- Software goals require complete Acceptance Tests.
- The multi-page UI, pilot evaluation, history and integrity rules are included.

## Version 1.0.1

Version 1.0.1 improves Acceptance Test readability without changing the data model or API.

- Acceptance Tests are displayed as `1. Acceptance Test`, `2. Acceptance Test`, and so on.
- Removing an Acceptance Test automatically closes numbering gaps in the editor.
- Saved goals, history and completion controls use the same numbering format.
- The Info page now shows the current application version.

## Persistence reliability (Phase 1)

- Run only one SMART Daily server process per data directory. The shared in-process queue serializes the complete read/check/write sequence across goal creation, completion, planning-quality ratings, day closures and pilot reviews. The combined day-closure read uses the same queue.
- JSON files retain their existing names and array format. No migration is required. Writes use unique temporary files in the destination directory, flush the file contents and rename into place. Existing files are not truncated in place.
- Before replacing an existing valid JSON file, the server stores its exact previous contents in `data/backups/<filename>`. A file that does not yet exist has no previous version to back up. Each backup is a single rolling previous version, not a full history or an off-device backup. If the backup write fails, the primary write is not attempted.
- Invalid JSON or a non-array root is rejected. If a primary file is missing but its backup exists, the server refuses to treat it as empty. A missing file without a backup is treated as a new empty collection. No automatic restoration or full record-schema validation is performed.
- The default data directory is `data/`; `SMART_DAILY_DATA_DIR` optionally selects another directory (relative paths resolve from the working directory). Never point multiple running instances at the same directory.
- The store protects concurrent HTTP requests within one process, not concurrent external file edits or multiple server processes. File contents are flushed before rename, but filesystem-specific crash/power-loss durability is not guaranteed.

### Manual recovery

1. Stop SMART Daily and any other processes accessing the data directory.
2. Copy the entire data directory (including backups) to a separate safe location before changing anything.
3. Inspect the affected backup in `data/backups/` and confirm it is a valid JSON array with the expected records.
4. If appropriate, copy the selected backup over the corresponding primary file in `data/`. A rolling backup represents the previous successful state; the latest update may need to be re-entered. Review related goal/day-closure files for consistency before restarting. Do not restore unrelated files blindly.
5. Start SMART Daily and verify the relevant goals, closures or pilot reviews.

Run `npm test` to execute the original suites plus isolated JSON-persistence and real HTTP concurrency regression tests. Tests use temporary directories and do not modify the application's historical data.


## Reliability update – Phase 2 (Backend Hardening)

- Calendar dates are validated centrally as actual Gregorian `YYYY-MM-DD` dates (years 0001–9999). An omitted `/api/goals` date still returns all goals; an explicitly empty, repeated or invalid date returns HTTP 400.
- Deadlines require an ISO date and time (`YYYY-MM-DDTHH:mm`, optional seconds, milliseconds and offset). The calendar date written in the deadline must not precede the goal date. Later deadlines remain allowed. Local date-time values are stored unchanged; no UTC conversion is applied by the server.
- A final pilot review requires exactly 14 inclusive calendar days, an end date no later than today in the server's local timezone, at least one evaluated goal, and no remaining planned goals in that period. Existing finalized reviews remain readable; API draft reviews without an overall rating remain supported. This protects finalization at the time of saving; it does not freeze every underlying historical day or goal in the period.
- POST API requests require a JSON object with `Content-Type: application/json`. Invalid JSON and invalid bodies return 400, oversized JSON returns 413, and unsupported request media types return 415. Unknown API endpoints return JSON 404. Internal failures return a generic 500 response; details stay in the server console.
- Startup binds to `127.0.0.1` by default. `PORT` defaults to `3000`; `HOST` may be explicitly set to a different interface only if the deployment is protected appropriately. There is no authentication or hardened multi-user deployment support. Do not expose this server directly to untrusted networks.
- `npm test` includes real HTTP regression checks and a startup binding test. All test data is created in isolated temporary directories. Existing data files are not migrated or rewritten during installation.
- At the end of Phase 2, the version was still 1.0.1. Phase 3 subsequently addressed frontend timezone handling and state management.


### Reliability update — Phase 3: frontend state management

- Read requests for goals, daily/weekly summaries, day closure, history, goal availability and pilot summary use per-view request tokens and selection checks. Superseded results (including errors) do not overwrite current state.
- The default deadline is 16:30 local time without a UTC conversion. Changing the goal date moves the deadline to that date and retains the chosen time; a later deadline can still be entered manually.
- Goal creation and pilot submission are locked while saving. Goal completion, planning-quality updates and day closure have in-flight guards that survive rendering a new set of controls. The selected day/week is not overwritten by a late completion response.
- Goal creation is unavailable while checking the day, for closed days, at the daily limit, or if availability cannot be verified. Use **Neu laden** to retry. The server remains authoritative. The form retains its input if saving fails.
- Pilot state is cleared/locked when its period changes or loading fails; finalized reviews remain read-only. Pilot date selectors are locked while submitting.
- The Markdown renderer escapes input and isolates links and code from emphasis processing. Only HTTP(S) links are supported; this remains a small Markdown subset, not a full CommonMark implementation.

Validation: `npm test` includes `tests/frontend-state.test.js`, which executes frontend functions against a minimal test DOM with controlled API responses and verifies timezones using separate Node processes. It is not a browser E2E test. An optional Chromium regression suite is included as `tests/frontend-browser.py`. Install Python Playwright and its Chromium browser separately (or set `CHROMIUM_PATH`), then run `python tests/frontend-browser.py`. It creates a temporary isolated data directory. In the audit environment Chromium launched, but localhost navigation was blocked by administrator policy; the browser suite could not be completed there. No runtime dependencies were added.

### Phase 4 – UI/UX refinement

- The daily workspace uses four stacked full-width panels for progress, saved goals, goal creation and closure. All five daily KPIs appear once; the closure panel shows assessed/total goals.
- The goal composer (open by default) and saved goal details use native keyboard-accessible disclosures. Input fields have no Markdown help or live preview; stored content retains safe Markdown rendering. A fresh composer adopts the selected day; an edited draft retains its own date and inputs while switching views or collapsing the form. Drafts are not persisted across reloads.
- Goal, day and pilot finalization require explicit confirmation. Existing backend validation and mutation locks still apply.
- Status labels, contrast, focus outlines, disabled states, a skip link and reduced-motion support improve accessibility. No new runtime dependencies or storage changes.
- `npm test` runs the existing regression suites. `python tests/ui-browser.py` optionally checks the actual UI assets in Chromium with synthetic API responses (Python Playwright and Chromium required); it is not an HTTP end-to-end test. `python tests/frontend-browser.py` remains the HTTP browser regression entry point.

## Version 1.1.0 — Reliability & Integrity Update

This release combines all five reliability phases. Package metadata, the lockfile, the navigation badge and the Info page identify version 1.1.0. No data migration or new runtime dependency is required. Calendar-week calculations now agree between the frontend and backend, including ISO year transitions; weeks outside the supported calendar year range 0001–9999 are rejected. Pilot weekday counts use whole weeks and a remainder of at most six days rather than iterating every date.

### Install or upgrade

1. Stop the running server and copy the existing `data/` directory (including backups) somewhere safe.
2. For an existing installation, extract the cumulative update into its project directory and overwrite only the packaged source and documentation files. The update contains no `data/` files and is cumulative from 1.0.1. Preserve any local source customizations separately before overwriting.
3. For a fresh installation, extract the clean full-project archive into a new directory. The server initializes an empty goals file on its first start. To carry over records, copy the existing `data/` directory before starting.
4. From the project root, run `npm ci`, `npm test`, then `npm start`. Open `http://127.0.0.1:3000`.
5. For rollback, stop the server and restore the previous project files and, if necessary, the corresponding saved data directory. Do not overwrite newer data blindly.

### Release verification

See `RELEASE-NOTES.md` for executed checks, remaining verification gates and limitations. `npm test` includes a real HTTP lifecycle smoke test (`tests/release-smoke.test.js`) that starts and restarts the normal Node server in an isolated data directory. The optional Python Playwright suites are run separately. A fresh dependency install and registry vulnerability scan require npm registry access. Never interpret an unavailable audit as a clean security result.
