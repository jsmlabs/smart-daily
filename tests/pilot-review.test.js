const assert = require("assert");
const { validatePilotReviewPayload, upsertPilotReview } = require("../lib/pilot-review");

const valid = validatePilotReviewPayload({
  structureRating: "yes",
  traceabilityRating: "partly",
  overallRating: "improved",
  reflection: "  Der Pilot war insgesamt hilfreich.  "
});

assert.strictEqual(valid.isValid, true);
assert.deepStrictEqual(valid.value, {
  structureRating: "yes",
  traceabilityRating: "partly",
  overallRating: "improved",
  reflection: "Der Pilot war insgesamt hilfreich."
});

// The final reflection is optional.
const withoutReflection = validatePilotReviewPayload({
  structureRating: "partly",
  traceabilityRating: "yes",
  overallRating: "partly_improved",
  reflection: ""
});
assert.strictEqual(withoutReflection.isValid, true);
assert.strictEqual(withoutReflection.value.reflection, "");

// Legacy 0.14 review payloads remain valid and map their conclusion into reflection.
const legacy = validatePilotReviewPayload({
  structureRating: "yes",
  traceabilityRating: "partly",
  conclusion: "  Legacy-Fazit  "
});
assert.strictEqual(legacy.isValid, true);
assert.deepStrictEqual(legacy.value, {
  structureRating: "yes",
  traceabilityRating: "partly",
  overallRating: "",
  reflection: "Legacy-Fazit"
});

const invalid = validatePilotReviewPayload({
  structureRating: "",
  traceabilityRating: "maybe",
  overallRating: "automatic_success",
  reflection: 42
});
assert.strictEqual(invalid.isValid, false);
assert.deepStrictEqual(Object.keys(invalid.fieldErrors).sort(), ["overallRating", "reflection", "structureRating", "traceabilityRating"]);

const original = [{
  startDate: "2026-08-10",
  endDate: "2026-08-23",
  structureRating: "partly",
  traceabilityRating: "yes",
  overallRating: "",
  reflection: "Alt"
}];

const replacement = {
  startDate: "2026-08-10",
  endDate: "2026-08-23",
  structureRating: "yes",
  traceabilityRating: "yes",
  overallRating: "improved",
  reflection: "Neu",
  finalizedAt: "2026-08-24T08:00:00.000Z"
};

const updated = upsertPilotReview(original, replacement);
assert.strictEqual(updated.length, 1);
assert.deepStrictEqual(updated[0], replacement);
assert.notStrictEqual(updated, original);

const appended = upsertPilotReview(original, {
  startDate: "2026-08-24",
  endDate: "2026-09-06",
  structureRating: "yes",
  traceabilityRating: "partly",
  overallRating: "partly_improved",
  reflection: "Zweiter Pilot"
});
assert.strictEqual(appended.length, 2);

console.log("Pilot review tests: PASS");
