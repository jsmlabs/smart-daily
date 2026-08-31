const assert = require("assert");
const { validatePlanningQualityPayload } = require("../lib/planning-quality");

assert.strictEqual(validatePlanningQualityPayload({ planningQuality: "" }).isValid, false);
assert.strictEqual(validatePlanningQualityPayload({ planningQuality: "excellent" }).isValid, false);
assert.strictEqual(validatePlanningQualityPayload({ planningQuality: "good", planningQualityReason: 5 }).isValid, false);

assert.deepStrictEqual(validatePlanningQualityPayload({ planningQuality: "good" }), {
  isValid: true,
  value: { planningQuality: "good", planningQualityReason: null }
});

assert.deepStrictEqual(validatePlanningQualityPayload({
  planningQuality: " partly ",
  planningQualityReason: "  Scope war etwas zu gross.  "
}), {
  isValid: true,
  value: { planningQuality: "partly", planningQualityReason: "Scope war etwas zu gross." }
});

assert.deepStrictEqual(validatePlanningQualityPayload({ planningQuality: "poor", planningQualityReason: "   " }), {
  isValid: true,
  value: { planningQuality: "poor", planningQualityReason: null }
});

console.log("Planning quality tests: PASS");
