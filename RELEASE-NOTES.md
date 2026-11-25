# SMART Daily v1.1.0 — Reliability & Integrity Update

Release candidate prepared on 2026-11-25. Local single-user application; no publication or deployment has been performed.

## Changes since 1.0.1

- Persistence: serialized mutations across JSON stores, atomic file replacement, rolling previous-state backups, fail-closed handling of damaged/missing files with backups.
- Backend: strict calendar and deadline validation, JSON request/error handling, loopback binding, pilot finalization constraints.
- Frontend: per-view request tokens, submit guards, fail-closed goal availability, local deadlines, Markdown escaping and URL preservation.
- UI: responsive daily workspace, native disclosures, status labels/colors, focus indicators, reduced motion and confirmation of irreversible actions.
- Release: synchronized version metadata and lockfile; ISO week boundary corrections; constant-time weekday counting; real HTTP lifecycle and restart smoke test.

## Verification record

Environment: Node.js 22.16.0, npm 10.9.2, Python Playwright with Chromium. Existing dependencies supplied in the original project were reused. All 67 locked dependency versions matched the installed package metadata; `npm ls --all` succeeded. No new dependencies and no changes to locked dependency versions.

| Check | Result |
| --- | --- |
| `npm test` | PASS — 21 test scripts, including 85 HTTP hardening requests and 20 release smoke HTTP requests |
| `tests/release-smoke.test.js` | PASS — normal server startup, assets and version, goal with acceptance test, completion, planning quality, daily/pilot closure, summaries/history, restart and byte-identical persistence |
| `tests/ui-browser.py` | PASS — Chromium with actual assets and simulated API responses; four viewport widths (320, 390, 768, 1440 px), keyboard, disclosures, draft handling and confirmation |
| `tests/frontend-browser.py` | BLOCKED — direct localhost navigation refused by browser administrator policy (`ERR_BLOCKED_BY_ADMINISTRATOR`) |
| `npm audit --omit=dev` | BLOCKED — npm registry DNS resolution failed (`EAI_AGAIN`); vulnerability status unknown |
| Fresh `npm ci` | Not verified — registry inaccessible; tests use existing locked dependencies |
| Historical source data | PASS — 54 goals and 19 closures; original bytes unchanged; unique IDs/dates, daily limit and closed-day consistency checks passed |
| Distribution | Clean source package and cumulative update exclude all user data, dependencies, Git history and environment files |

The direct browser-to-server end-to-end gate and registry audit must still be run locally before declaring the release fully verified:

```sh
npm ci
npm test
npm audit --omit=dev
python -m pip install playwright
python -m playwright install chromium
python tests/ui-browser.py
python tests/frontend-browser.py
```

Python/Playwright are optional test tooling and are not runtime dependencies. A failed registry audit should be investigated before distributing the software.

## Compatibility and limitations

The API and JSON data format remain compatible. No data migration is included. Week selection rejects ISO weeks that extend outside years 0001–9999. The standard daily/weekly weighted completion score and the pilot achievement metric retain their existing distinct definitions. The system assumes a single server process per data directory; rolling backups are not off-device backups or a guarantee against power failure. The local server is unauthenticated; do not expose it to untrusted networks. Localhost binding is not a complete security boundary. No formal security or accessibility certification was performed. Drafts remain in the current browser session only. The final pilot review does not freeze all underlying days/goals. These limits remain intentional or unresolved rather than silently changing existing business rules.
