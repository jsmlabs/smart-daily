const requiredGoalFields = [
  "goalType",
  "date",
  "title",
  "specific",
  "measurable",
  "attractive",
  "realistic",
  "terminated"
];

const goalFieldLabels = {
  goalType: "Art des Ziels",
  date: "Datum",
  title: "Aufgabe / Ziel",
  specific: "S - Spezifisch",
  measurable: "M - Messbar",
  attractive: "A - Attraktiv",
  realistic: "R - Realistisch",
  terminated: "T - Terminiert"
};

const { normalizeGoalType } = require("./goal-type");
const { isValidDateValue, isValidDeadline } = require("./date-validation");

function validateGoalPayload(body = {}) {
  const fieldErrors = {};
  if (!body || typeof body !== "object" || Array.isArray(body)) body = {};

  for (const field of requiredGoalFields) {
    if (typeof body[field] !== "string" || body[field].trim() === "") {
      fieldErrors[field] = `${goalFieldLabels[field]} ist erforderlich.`;
    }
  }

  if (!fieldErrors.title && body.title.trim().length > 160) {
    fieldErrors.title = "Aufgabe / Ziel darf maximal 160 Zeichen enthalten.";
  }

  if (!fieldErrors.goalType && !normalizeGoalType(body.goalType)) {
    fieldErrors.goalType = "Art des Ziels muss Allgemeines Tagesziel oder Softwareziel sein.";
  }

  if (!fieldErrors.date && !isValidDateValue(body.date.trim())) {
    fieldErrors.date = "Datum muss ein gültiges Datum enthalten.";
  }

  if (!fieldErrors.terminated && !isValidDeadline(body.terminated.trim())) {
    fieldErrors.terminated = "T - Terminiert muss ein gültiges Datum und eine gültige Uhrzeit enthalten.";
  }

  if (!fieldErrors.date && !fieldErrors.terminated && body.terminated.trim().slice(0, 10) < body.date.trim()) {
    fieldErrors.terminated = "T - Terminiert darf nicht vor dem Zieldatum liegen.";
  }

  return {
    isValid: Object.keys(fieldErrors).length === 0,
    fieldErrors
  };
}

module.exports = {
  requiredGoalFields,
  goalFieldLabels,
  validateGoalPayload
};
