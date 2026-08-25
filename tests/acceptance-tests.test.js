const assert = require("assert");
const {
  normalizeAcceptanceTests,
  validateAcceptanceTestResults,
  allAcceptanceTestsPassed
} = require("../lib/acceptance-tests");

assert.deepStrictEqual(normalizeAcceptanceTests(undefined), []);
assert.deepStrictEqual(normalizeAcceptanceTests([]), []);
assert.strictEqual(normalizeAcceptanceTests([{
  initialState: "ready",
  action: "",
  expectedResult: "saved"
}]), null);

const normalized = normalizeAcceptanceTests([
  { initialState: "  Start  ", action: " Klick ", expectedResult: " Ergebnis " },
  { initialState: "A", action: "B", expectedResult: "C" }
]);
assert.deepStrictEqual(normalized, [
  { initialState: "Start", action: "Klick", expectedResult: "Ergebnis" },
  { initialState: "A", action: "B", expectedResult: "C" }
]);

const tests = [
  { id: "one", ...normalized[0] },
  { id: "two", ...normalized[1] }
];

assert.strictEqual(validateAcceptanceTestResults(tests, []).isValid, false);
assert.strictEqual(validateAcceptanceTestResults(tests, [
  { id: "one", result: "passed" },
  { id: "two", result: "" }
]).isValid, false);

const mixed = validateAcceptanceTestResults(tests, [
  { id: "one", result: "passed" },
  { id: "two", result: "failed" }
]);
assert.strictEqual(mixed.isValid, true);
assert.strictEqual(allAcceptanceTestsPassed(mixed.results), false);

const passed = validateAcceptanceTestResults(tests, [
  { id: "one", result: "passed" },
  { id: "two", result: "passed" }
]);
assert.strictEqual(passed.isValid, true);
assert.strictEqual(allAcceptanceTestsPassed(passed.results), true);

assert.deepStrictEqual(validateAcceptanceTestResults([], undefined), { isValid: true, results: [] });

console.log("Acceptance tests: PASS");
