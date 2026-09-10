const assert = require("assert");
const { normalizeGoalType, validateSoftwareAcceptanceRequirement } = require("../lib/goal-type");

assert.strictEqual(normalizeGoalType("general"), "general");
assert.strictEqual(normalizeGoalType(" software "), "software");
assert.strictEqual(normalizeGoalType("other"), null);
assert.strictEqual(normalizeGoalType(undefined), null);

assert.strictEqual(validateSoftwareAcceptanceRequirement("general", []), null);
assert.strictEqual(validateSoftwareAcceptanceRequirement("general", [{ initialState: "A", action: "B", expectedResult: "C" }]), null);
assert.match(validateSoftwareAcceptanceRequirement("software", []), /mindestens ein vollständiger Acceptance Test/);
assert.strictEqual(validateSoftwareAcceptanceRequirement("software", [{ initialState: "A", action: "B", expectedResult: "C" }]), null);

console.log("Goal type tests: PASS");
