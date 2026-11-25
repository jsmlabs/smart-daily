<div align="center">
  <h1>SMART Daily</h1>
  <p><strong>Plan with intent. Execute with focus. Review with evidence.</strong></p>
  <p>A local-first workspace for measurable daily goals and objective progress tracking.</p>
  <p>
    <img src="https://img.shields.io/badge/version-1.1.1-161616?style=flat-square" alt="Version 1.1.1">
    <img src="https://img.shields.io/badge/Node.js-22%2B-43853d?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 22 or newer">
    <img src="https://img.shields.io/badge/storage-local%20JSON-64748b?style=flat-square" alt="Local JSON storage">
    <img src="https://img.shields.io/badge/interface-de--CH-64748b?style=flat-square" alt="Swiss German locale">
  </p>
  <p>
    <a href="#quick-start">Quick start</a> ·
    <a href="#how-it-works">Workflow</a> ·
    <a href="#evaluation">Evaluation</a> ·
    <a href="docs/technical-reference.md">Technical reference</a> ·
    <a href="RELEASE-NOTES.md">Release notes</a>
  </p>
</div>

---

## Overview

SMART Daily turns daily work into a repeatable cycle of planning, execution and evaluation. Instead of maintaining an unrestricted task list, define up to **three SMART goals per workday**, establish measurable criteria before starting, and record the outcome against those criteria.

<p align="center">
  <img src="docs/assets/daily-overview.webp" alt="SMART Daily showing three example goals and a weighted daily completion rate of 75 percent" width="100%">
  <br>
  <sub>Actual application, v1.1.1 · Synthetic example data · Daily overview (goal editor and day closure below).</sub>
</p>

| Capability | What it provides |
| --- | --- |
| **Focused planning** | A daily limit of three goals, five SMART criteria and explicit deadlines. |
| **Acceptance tests** | Define initial state, action and expected result for software goals. |
| **Objective evaluation** | Reached, partially reached or not reached; optional planning-quality feedback. |
| **Progress over time** | Daily and weekly metrics, 14-day pilot reviews and read-only completion history. |
| **Local ownership** | JSON persistence, serialized writes and rolling backups without a cloud account. |

## Quick start

**Requirements:** Node.js 22 or newer, npm, a modern browser and access to this private repository.

```bash
git clone https://github.com/jsmlabs/smart-daily.git
cd smart-daily
npm ci
npm start
```

Open **[http://127.0.0.1:3000](http://127.0.0.1:3000)**. No build step, separate database or external runtime service is required. Stop the server with `Ctrl+C`.

To verify the installation, run `npm test`. For an existing installation, back up the configured data directory before updating. See [upgrade and recovery](docs/technical-reference.md#local-data-and-recovery).

## How it works

```mermaid
flowchart LR
    A[Define goals] --> B[Set acceptance criteria]
    B --> C[Execute]
    C --> D[Evaluate outcomes]
    D --> E[Close workday]
    E --> F[Review progress]
```

The interface is in German (de-CH). Every goal defines the following criteria before execution:

| SMART | Question to answer |
| :---: | --- |
| **S** — Spezifisch | What exactly will be achieved? |
| **M** — Messbar | How will success be measured? |
| **A** — Attraktiv | Why is this goal worthwhile? |
| **R** — Realistisch | Is it feasible within the available resources? |
| **T** — Terminiert | What is the deadline? |

For software goals, at least one acceptance test is required before implementation. General goals can use tests optionally. Once evaluated, a goal cannot be edited or deleted through the API; a workday can be closed only after all its goals have been assessed.

### Workspace

| View | Purpose |
| --- | --- |
| **Heute** | Plan, assess and close the current or selected workday. |
| **Woche** | Compare daily outcomes and inspect the aggregated ISO-week result. |
| **Pilot** | Evaluate a period, compare two weeks and finalize a 14-day pilot. |
| **Historie** | Review completed goals, acceptance-test results and reflections. |
| **Info** | View application version and storage information. |

## Evaluation

Daily and weekly completion rates use a weighted score:

| Outcome | Weight |
| --- | ---: |
| Erreicht — reached | 100% |
| Teilweise erreicht — partially reached | 50% |
| Nicht erreicht — not reached | 0% |
| Geplant — planned | Excluded |

For example, one reached goal and one partially reached goal yield **75%**. A third planned goal does not affect the rate until assessed. Weekly rates aggregate all assessed goals rather than averaging daily percentages.

The pilot uses a separate strict achievement rate and weekday usage rate. See [metric definitions](docs/technical-reference.md#evaluation-metrics) for the formulas and edge cases.

## Architecture

```mermaid
flowchart TD
    UI[Browser · HTML / CSS / JavaScript] -->|Local HTTP / JSON| API[Express · server.js]
    API --> Logic[Domain rules & validation · lib/]
    Logic --> Store[Serialized JSON persistence]
    Store --> Data[(Local JSON files)]
    Store --> Backup[(Rolling backups)]
```

| Layer | Location |
| --- | --- |
| Interface | [`public/`](public/) |
| API | [`server.js`](server.js) |
| Domain and persistence | [`lib/`](lib/) |
| Regression tests | [`tests/`](tests/) |
| Documentation | [`docs/`](docs/) |

Built with Node.js, Express and vanilla JavaScript. Express is the only direct runtime dependency.

## Development and verification

```bash
npm test
npm audit --omit=dev
```

The test command runs 21 regression scripts covering business rules, real HTTP requests, parallel writes, frontend state and persistence after server restart. Optional Chromium tests are documented in the [technical reference](docs/technical-reference.md#development-and-verification).

The [v1.1.1 verification record](RELEASE-NOTES.md#verification-record-2026-11-25) distinguishes passed tests from outstanding checks. A successful test run is not a security certification.

## Data and privacy

By default, the server listens on `127.0.0.1:3000`, and the application stores its records in the ignored `data/` directory. SMART Daily is intended for a trusted local user and one server process per data directory. It is **not** designed for public network exposure or multi-user operation.

| Documentation | Topics |
| --- | --- |
| [Technical reference](docs/technical-reference.md) | Business rules, metrics, configuration, recovery, HTTP API and security scope |
| [Release notes](RELEASE-NOTES.md) | Changes, verification evidence and known limitations |

---

<div align="center">
  <sub>SMART Daily · <a href="https://github.com/jsmlabs">JSM Labs</a> · <a href="https://github.com/jsmlabs/smart-daily/commits/main/">Commit history</a></sub>
</div>
