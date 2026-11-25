# SMART Daily — Release notes

## 1.1.1 — Repository quality and local hardening

### Changes

- Replaced the accumulated README with a current setup guide, workflow, business rules, metric definitions, architecture, configuration, storage/recovery instructions and API reference.
- Added default loopback Host validation to reduce DNS-rebinding exposure; reject API requests carrying a foreign or opaque Origin. Native clients without an Origin remain supported. API responses use `Cache-Control: no-store`; responses also include `nosniff`, frame denial and a no-referrer policy.
- Enforced the existing 160-character title limit on the server and added regression cases for the boundary.
- Excluded the entire default data directory, environment files, logs and optional Python/browser test artifacts from Git.
- Declared Node.js 22+ in package metadata, synchronized the version across package metadata, lockfile and UI, and kept all dependency versions unchanged.
- Preserved the full-width daily UI, existing JSON format and business workflow. No migration, new runtime dependency or release-policy automation.

### Verification record (2026-11-25)

Node.js 22.16.0 with existing lockfile-matched dependencies. HTTP tests run against isolated data directories. No production data was used.

| Check | Result |
| --- | --- |
| `npm test` | PASS — all 21 scripts |
| Backend hardening | PASS — 91 real HTTP requests, including foreign Host/Origin and overlong-title rejection |
| Persistence HTTP regression | PASS — concurrent writes, closure races, recovery from simulated failure |
| Release smoke | PASS — 20 HTTP requests, complete lifecycle, restart and unchanged persisted files |
| `python tests/ui-browser.py` | PASS — actual assets, mocked API, keyboard and confirmation flows, 320/390/768/1440 px |
| `npm ls --all` | PASS |
| `npm audit --omit=dev` | BLOCKED — registry DNS resolution (`EAI_AGAIN`); vulnerability status unknown |
| `python tests/frontend-browser.py` | BLOCKED — direct browser navigation refused (`ERR_BLOCKED_BY_ADMINISTRATOR`) |
| Fresh `npm ci` | Not verified in this environment; registry inaccessible |

Expected filesystem and JSON exceptions are deliberately triggered in failure-recovery tests. Their presence in test output does not indicate a failed test when the suite exits successfully.

### Compatibility and limitations

No data migration. Run one server process per data directory. Keep the default loopback binding; a manually configured non-loopback `HOST` bypasses default loopback Host validation. Local access controls do not provide authentication, user isolation or a complete network-security boundary. Backups retain the previous state, not an off-device copy or guaranteed power-loss recovery. No formal accessibility or security certification. Drafts are not retained across browser reloads; final pilot reviews do not freeze all underlying goals.

Complete a fresh installation, dependency audit and direct browser-to-server test on a machine with registry and localhost access before declaring all verification gates passed. See [README](README.md#development-and-verification) for commands.

## 1.1.0 — Reliability & Integrity Update

- Serialized JSON mutations across all stores, atomic replacement, rolling backups and fail-closed handling of damaged data.
- Strict date/deadline validation, consistent API errors, default loopback binding and pilot finalization constraints.
- Per-view request tokens, submit guards, fail-closed goal availability and local deadline handling.
- Safe Markdown links and code, status labels, keyboard-accessible disclosures, focus indicators and irreversible-action confirmations.
- ISO-week boundary corrections, constant-time weekday counts and complete HTTP lifecycle/restart regression.
- Follow-up UI correction: full-width daily sections and open-by-default goal form; removed Markdown editor hints and live preview while preserving saved-content rendering.

Earlier detailed history remains in the repository's Git commits. No automatic GitHub release or tag is created by this document.
