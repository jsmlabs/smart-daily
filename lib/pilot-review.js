const allowedRatings = new Set(["yes", "partly", "no"]);
const allowedOverallRatings = new Set(["improved", "partly_improved", "not_improved"]);

function validatePilotReviewPayload(body = {}) {
  const fieldErrors = {};
  const structureRating = typeof body.structureRating === "string" ? body.structureRating.trim() : "";
  const traceabilityRating = typeof body.traceabilityRating === "string" ? body.traceabilityRating.trim() : "";
  const overallRating = typeof body.overallRating === "string" ? body.overallRating.trim() : "";
  const legacyConclusion = typeof body.conclusion === "string" ? body.conclusion.trim() : "";
  const reflection = typeof body.reflection === "string" ? body.reflection.trim() : legacyConclusion;

  if (!allowedRatings.has(structureRating)) {
    fieldErrors.structureRating = "Bitte die Auswirkung auf die Tagesstruktur bewerten.";
  }

  if (!allowedRatings.has(traceabilityRating)) {
    fieldErrors.traceabilityRating = "Bitte die Auswirkung auf die Nachvollziehbarkeit bewerten.";
  }

  if (overallRating && !allowedOverallRatings.has(overallRating)) {
    fieldErrors.overallRating = "Bitte eine gültige Schlussbewertung auswählen.";
  }

  if (body.reflection !== undefined && typeof body.reflection !== "string") {
    fieldErrors.reflection = "Die Abschlussreflexion muss Text sein.";
  }

  return {
    isValid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    value: {
      structureRating,
      traceabilityRating,
      overallRating,
      reflection
    }
  };
}

function upsertPilotReview(reviews, review) {
  const index = reviews.findIndex((item) => {
    return item.startDate === review.startDate && item.endDate === review.endDate;
  });

  if (index === -1) {
    return [...reviews, review];
  }

  const updated = [...reviews];
  updated[index] = review;
  return updated;
}

module.exports = { validatePilotReviewPayload, upsertPilotReview };
