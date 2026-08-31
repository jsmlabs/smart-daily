const allowedPlanningQualities = new Set(["good", "partly", "poor"]);

function validatePlanningQualityPayload(body = {}) {
  const planningQuality = typeof body.planningQuality === "string" ? body.planningQuality.trim() : "";
  const planningQualityReason = body.planningQualityReason == null
    ? ""
    : (typeof body.planningQualityReason === "string" ? body.planningQualityReason.trim() : null);

  if (!allowedPlanningQualities.has(planningQuality)) {
    return { isValid: false, error: "Invalid planning quality." };
  }

  if (planningQualityReason === null) {
    return { isValid: false, error: "Field 'planningQualityReason' must be a string." };
  }

  return {
    isValid: true,
    value: { planningQuality, planningQualityReason: planningQualityReason || null }
  };
}

module.exports = { allowedPlanningQualities, validatePlanningQualityPayload };
