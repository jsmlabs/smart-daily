# SMART Daily 1.0.1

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
http://localhost:3000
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
