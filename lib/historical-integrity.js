const protectedHistoricalFields = new Set([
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
]);

function isCompletedGoal(goal) {
  return Boolean(goal) && goal.status !== "planned";
}

function findProtectedHistoricalField(payload = {}) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  return Object.keys(payload).find((field) => protectedHistoricalFields.has(field)) || null;
}

function validatePostCompletionMutationPayload(payload = {}, allowedFields = []) {
  const protectedField = findProtectedHistoricalField(payload);

  if (protectedField) {
    return {
      isValid: false,
      error: `Abgeschlossene Ziele sind unveränderbar. Feld '${protectedField}' darf nicht geändert werden.`
    };
  }

  const allowed = new Set(allowedFields);
  const unsupportedField = Object.keys(payload).find((field) => !allowed.has(field));

  if (unsupportedField) {
    return {
      isValid: false,
      error: `Feld '${unsupportedField}' ist für diese Aktion nicht erlaubt.`
    };
  }

  return { isValid: true };
}

module.exports = {
  protectedHistoricalFields,
  isCompletedGoal,
  findProtectedHistoricalField,
  validatePostCompletionMutationPayload
};
