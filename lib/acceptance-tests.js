const allowedResults = new Set(["passed", "failed"]);

function normalizeAcceptanceTests(value) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;

  const normalized = [];
  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const initialState = typeof item.initialState === "string" ? item.initialState.trim() : "";
    const action = typeof item.action === "string" ? item.action.trim() : "";
    const expectedResult = typeof item.expectedResult === "string" ? item.expectedResult.trim() : "";

    if (!initialState || !action || !expectedResult) return null;
    normalized.push({ initialState, action, expectedResult });
  }

  return normalized;
}

function validateAcceptanceTestResults(acceptanceTests, value) {
  const tests = Array.isArray(acceptanceTests) ? acceptanceTests : [];
  if (tests.length === 0) return { isValid: true, results: [] };
  if (!Array.isArray(value) || value.length !== tests.length) {
    return { isValid: false, error: "Bitte alle Acceptance Tests bewerten." };
  }

  const byId = new Map(value.map((item) => [item?.id, item?.result]));
  const results = [];

  for (const test of tests) {
    const result = byId.get(test.id);
    if (!allowedResults.has(result)) {
      return { isValid: false, error: "Bitte alle Acceptance Tests als bestanden oder nicht bestanden bewerten." };
    }
    results.push({ id: test.id, result });
  }

  return { isValid: true, results };
}

function allAcceptanceTestsPassed(results) {
  return results.every((item) => item.result === "passed");
}

module.exports = {
  normalizeAcceptanceTests,
  validateAcceptanceTestResults,
  allAcceptanceTestsPassed
};
