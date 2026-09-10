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

function validateGoalPayload(body = {}) {
  const fieldErrors = {};

  for (const field of requiredGoalFields) {
    if (typeof body[field] !== "string" || body[field].trim() === "") {
      fieldErrors[field] = `${goalFieldLabels[field]} ist erforderlich.`;
    }
  }

  if (!fieldErrors.goalType && !normalizeGoalType(body.goalType)) {
    fieldErrors.goalType = "Art des Ziels muss Allgemeines Tagesziel oder Softwareziel sein.";
  }

  if (!fieldErrors.date && !isValidDateValue(body.date.trim())) {
    fieldErrors.date = "Datum muss ein gültiges Datum enthalten.";
  }

  if (!fieldErrors.terminated && Number.isNaN(new Date(body.terminated.trim()).getTime())) {
    fieldErrors.terminated = "T - Terminiert muss ein gültiges Datum und eine gültige Uhrzeit enthalten.";
  }

  return {
    isValid: Object.keys(fieldErrors).length === 0,
    fieldErrors
  };
}

function isValidDateValue(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

module.exports = {
  requiredGoalFields,
  goalFieldLabels,
  validateGoalPayload
};
