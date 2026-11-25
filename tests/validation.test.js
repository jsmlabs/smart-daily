const assert = require("assert");
const { validateGoalPayload } = require("../lib/validation");

const validGoal = {
  goalType: "general",
  date: "2026-08-20",
  title: "Validierung implementieren",
  specific: "Pflichtfelder prüfen.",
  measurable: "Alle Tests bestehen.",
  attractive: "Verbessert die Datenqualität.",
  realistic: "Klar begrenzter Scope.",
  terminated: "2026-08-20T16:30"
};

assert.deepStrictEqual(validateGoalPayload(validGoal), {
  isValid: true,
  fieldErrors: {}
});

for (const field of Object.keys(validGoal)) {
  const missing = { ...validGoal, [field]: "" };
  const result = validateGoalPayload(missing);
  assert.strictEqual(result.isValid, false);
  assert.ok(result.fieldErrors[field]);
}

const whitespace = validateGoalPayload({ ...validGoal, specific: "   \t  " });
assert.strictEqual(whitespace.isValid, false);
assert.ok(whitespace.fieldErrors.specific);

assert.equal(validateGoalPayload({ ...validGoal, title: "a".repeat(160) }).isValid, true);
assert.ok(validateGoalPayload({ ...validGoal, title: "a".repeat(161) }).fieldErrors.title);

const multipleMissing = validateGoalPayload({ ...validGoal, title: "", measurable: "   " });
assert.strictEqual(multipleMissing.isValid, false);
assert.ok(multipleMissing.fieldErrors.title);
assert.ok(multipleMissing.fieldErrors.measurable);

const invalidDate = validateGoalPayload({ ...validGoal, date: "2026-02-31" });
assert.strictEqual(invalidDate.isValid, false);
assert.ok(invalidDate.fieldErrors.date);

const invalidDeadline = validateGoalPayload({ ...validGoal, terminated: "invalid" });
assert.strictEqual(invalidDeadline.isValid, false);
assert.ok(invalidDeadline.fieldErrors.terminated);

console.log("Goal validation tests: PASS");

const invalidGoalType = validateGoalPayload({ ...validGoal, goalType: "invalid" });
assert.strictEqual(invalidGoalType.isValid, false);
assert.ok(invalidGoalType.fieldErrors.goalType);

const { isValidDateValue, isValidDeadline, localDateValue } = require("../lib/date-validation");
for (const value of ["2000-02-29", "2024-02-29", "0099-01-01"]) assert.ok(isValidDateValue(value));
for (const value of ["1900-02-29", "2025-02-29", "2026-04-31", "0000-01-01", null, ["2020-01-01"]]) assert.equal(isValidDateValue(value), false);
for (const value of ["2020-02-29T16:30", "2020-02-29T00:00:00Z", "2020-02-29T16:30:59.123+01:00"]) assert.ok(isValidDeadline(value));
for (const value of ["2020-02-29", "2020-02-29T24:00", "2020-02-29T16:30:60", "2020-02-30T16:30", null]) assert.equal(isValidDeadline(value), false);
assert.equal(localDateValue(new Date(2020, 1, 29, 23, 59)), "2020-02-29");
assert.equal(validateGoalPayload(null).isValid, false);
