const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "public", "index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "public", "app.js"), "utf8");

for (const page of ["heute", "woche", "pilot", "historie", "info"]) {
  assert.match(html, new RegExp(`data-page="${page}"`), `Seite ${page} fehlt.`);
  assert.match(html, new RegExp(`data-nav-page="${page}"`), `Navigation für ${page} fehlt.`);
}

for (const id of [
  "goal-form",
  "daily-summary",
  "goals",
  "day-closure",
  "weekly-summary",
  "pilot-summary",
  "pilot-review-form",
  "history"
]) {
  assert.match(html, new RegExp(`id="${id}"`), `Bestehender UI-Anker ${id} fehlt.`);
}

assert.match(app, /function showAppPage\(/, "Seitenumschaltung fehlt.");
assert.match(app, /<details class="history-disclosure">/, "Historie ist nicht progressiv aufklappbar.");
assert.match(app, /history\.pushState/, "Navigation aktualisiert den URL-Hash nicht.");

assert.ok(html.includes('name="goalType"'), "Goal type selector must exist.");
assert.ok(html.includes('value="software"'), "Software goal type must be selectable.");
assert.ok(html.includes('Acceptance Tests (optional)'), "Acceptance-test guidance must remain visible.");

assert.match(html, /<details id="goal-composer" class="goal-composer" open>/);
assert.match(html, /class="panel composer-panel"/);
assert.doesNotMatch(html, /daily-workspace|smart-editor-grid/);
assert.match(html, /id="message" class="message workspace-message" role="status"/);
assert.match(html, /class="skip-link"/);
assert.match(app, /<details class="goal-disclosure">/);
assert.match(app, /role="progressbar"/);
assert.match(app, /function syncFreshComposer\(/);
console.log("UI structure tests: PASS");
