const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const app = fs.readFileSync(path.join(root, "public", "app.js"), "utf8");

assert.match(app, /function renumberAcceptanceTestEditors\(\)/, "Editor numbering helper is missing.");
assert.ok(app.includes("`${index + 1}. Acceptance Test`"), "Editor must render numbered Acceptance Test titles.");
assert.ok(app.includes("<strong>${index + 1}. Acceptance Test</strong>"), "Saved Acceptance Tests must use the numbered format.");
assert.ok(app.includes("<span>${index + 1}. Acceptance Test</span>"), "Completion controls must use the numbered format.");
assert.match(app, /row\.remove\(\);\s*renumberAcceptanceTestEditors\(\);/, "Removing a test must renumber remaining editor rows.");

console.log("Acceptance Test numbering tests: PASS");
