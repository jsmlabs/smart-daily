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
