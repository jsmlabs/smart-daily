const assert = require("assert");
const { validatePilotReviewPayload, upsertPilotReview } = require("../lib/pilot-review");

const valid = validatePilotReviewPayload({
  structureRating: "yes",
  traceabilityRating: "partly",
  conclusion: "  Der Pilot war insgesamt hilfreich.  "
});

assert.strictEqual(valid.isValid, true);
assert.deepStrictEqual(valid.value, {
  structureRating: "yes",
  traceabilityRating: "partly",
  conclusion: "Der Pilot war insgesamt hilfreich."
});

const invalid = validatePilotReviewPayload({
  structureRating: "",
  traceabilityRating: "maybe",
  conclusion: "   "
});
assert.strictEqual(invalid.isValid, false);
assert.deepStrictEqual(Object.keys(invalid.fieldErrors).sort(), ["conclusion", "structureRating", "traceabilityRating"]);

const original = [{
  startDate: "2026-08-10",
  endDate: "2026-08-21",
  structureRating: "partly",
  traceabilityRating: "yes",
  conclusion: "Alt"
}];

const replacement = {
  startDate: "2026-08-10",
  endDate: "2026-08-21",
  structureRating: "yes",
  traceabilityRating: "yes",
  conclusion: "Neu"
};

const updated = upsertPilotReview(original, replacement);
assert.strictEqual(updated.length, 1);
assert.deepStrictEqual(updated[0], replacement);
assert.notStrictEqual(updated, original);

const appended = upsertPilotReview(original, {
  startDate: "2026-08-24",
  endDate: "2026-09-04",
  structureRating: "yes",
  traceabilityRating: "partly",
  conclusion: "Zweiter Pilot"
});
assert.strictEqual(appended.length, 2);

console.log("Pilot review tests: PASS");
