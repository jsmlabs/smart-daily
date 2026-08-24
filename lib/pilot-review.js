const allowedRatings = new Set(["yes", "partly", "no"]);

function validatePilotReviewPayload(body = {}) {
  const fieldErrors = {};
  const structureRating = typeof body.structureRating === "string" ? body.structureRating.trim() : "";
  const traceabilityRating = typeof body.traceabilityRating === "string" ? body.traceabilityRating.trim() : "";
  const conclusion = typeof body.conclusion === "string" ? body.conclusion.trim() : "";

  if (!allowedRatings.has(structureRating)) {
    fieldErrors.structureRating = "Bitte die Auswirkung auf die Tagesstruktur bewerten.";
  }

  if (!allowedRatings.has(traceabilityRating)) {
    fieldErrors.traceabilityRating = "Bitte die Auswirkung auf die Nachvollziehbarkeit bewerten.";
  }

  if (!conclusion) {
    fieldErrors.conclusion = "Bitte ein kurzes Pilot-Fazit erfassen.";
  }

  return {
    isValid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    value: {
      structureRating,
      traceabilityRating,
      conclusion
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
