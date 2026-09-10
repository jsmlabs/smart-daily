const goalTypes = new Set(["general", "software"]);

function normalizeGoalType(value) {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return goalTypes.has(normalized) ? normalized : null;
}

function validateSoftwareAcceptanceRequirement(goalType, acceptanceTests) {
  if (goalType === "software" && (!Array.isArray(acceptanceTests) || acceptanceTests.length === 0)) {
    return "Für Softwareziele muss vor der Umsetzung mindestens ein vollständiger Acceptance Test definiert werden.";
  }
  return null;
}

module.exports = {
  goalTypes,
  normalizeGoalType,
  validateSoftwareAcceptanceRequirement
};
