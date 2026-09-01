const assert = require("assert");
const {
  protectedHistoricalFields,
  isCompletedGoal,
  findProtectedHistoricalField,
  validatePostCompletionMutationPayload
} = require("../lib/historical-integrity");

assert.strictEqual(isCompletedGoal({ status: "planned" }), false);
assert.strictEqual(isCompletedGoal({ status: "completed" }), true);
assert.strictEqual(isCompletedGoal({ status: "partially_completed" }), true);
assert.strictEqual(isCompletedGoal({ status: "not_completed" }), true);
assert.strictEqual(isCompletedGoal(null), false);

for (const field of [
  "date",
  "title",
  "specific",
  "measurable",
  "attractive",
  "realistic",
  "terminated",
  "acceptanceTests",
  "status",
  "reflection",
  "completedAt",
  "createdAt"
]) {
  assert.strictEqual(protectedHistoricalFields.has(field), true);
  assert.strictEqual(findProtectedHistoricalField({ [field]: "changed" }), field);
}

assert.strictEqual(findProtectedHistoricalField({ planningQuality: "good" }), null);

assert.deepStrictEqual(
  validatePostCompletionMutationPayload(
    { planningQuality: "good", planningQualityReason: "Realistisch geplant." },
    ["planningQuality", "planningQualityReason"]
  ),
  { isValid: true }
);

const protectedAttempt = validatePostCompletionMutationPayload(
  { planningQuality: "good", title: "Nachträglich geändert" },
  ["planningQuality", "planningQualityReason"]
);
assert.strictEqual(protectedAttempt.isValid, false);
assert.match(protectedAttempt.error, /unveränderbar/i);
assert.match(protectedAttempt.error, /title/i);

const unsupportedAttempt = validatePostCompletionMutationPayload(
  { planningQuality: "good", unexpected: true },
  ["planningQuality", "planningQualityReason"]
);
assert.strictEqual(unsupportedAttempt.isValid, false);
assert.match(unsupportedAttempt.error, /nicht erlaubt/i);

console.log("Historical integrity tests: PASS");
