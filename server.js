const express = require("express");
const path = require("path");
const crypto = require("crypto");
const { createJsonStore } = require("./lib/json-store");

const app = express();
const PORT = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
const HOST = process.env.HOST || "127.0.0.1";
app.disable("x-powered-by");

const dataDirectory = process.env.SMART_DAILY_DATA_DIR
  ? path.resolve(process.env.SMART_DAILY_DATA_DIR)
  : path.join(__dirname, "data");
const store = createJsonStore(dataDirectory);
const publicDirectory = path.join(__dirname, "public");

const completionStatuses = new Set([
  "completed",
  "partially_completed",
  "not_completed"
]);

// The default local service must not answer requests addressed to arbitrary DNS names.
app.use((req, res, next) => {
  const host = req.get("host") || "";
  const localHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/i;
  const loopbackBinding = ["127.0.0.1", "localhost", "::1"].includes(HOST.toLowerCase());
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "DENY");
  res.set("Referrer-Policy", "no-referrer");
  if (/^\/api(?:\/|$)/i.test(req.path)) {
    res.set("Cache-Control", "no-store");
  }
  if (loopbackBinding && !localHost.test(host)) {
    return res.status(403).json({ error: "Untrusted Host header." });
  }
  next();
});
app.use("/api", (req, res, next) => {
  const origin = req.get("origin");
  if (origin !== undefined) {
    let expected;
    try { expected = new URL(`http://${req.get("host")}`).origin; } catch { /* Invalid authority. */ }
    if (origin !== expected) return res.status(403).json({ error: "Cross-origin API request denied." });
  }
  next();
});
app.use(express.json());
app.use("/api", (req, res, next) => {
  if (req.method === "POST") {
    if (!req.is("application/json")) {
      return res.status(415).json({ error: "Content-Type must be application/json." });
    }
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Request body must be a JSON object." });
    }
  }
  next();
});
app.use(express.static(publicDirectory));

const ensureDataFile = () => store.initialize("goals.json");
const readGoals = () => store.read("goals.json");
const writeGoals = (goals) => store.write("goals.json", goals);
const readPilotReviews = () => store.read("pilot-reviews.json");
const writePilotReviews = (reviews) => store.write("pilot-reviews.json", reviews);
const readDayClosures = () => store.read("day-closures.json");
const writeDayClosures = (closures) => store.write("day-closures.json", closures);

// One queue across all files: closure checks and goal mutations must be ordered together.
const serialized = (handler) => (req, res, next) =>
  store.run(() => handler(req, res, next));

function validateCompletionPayload(body) {
  if (!completionStatuses.has(body.status)) {
    return "Invalid completion status.";
  }

  if (body.reflection !== undefined && body.reflection !== null && typeof body.reflection !== "string") {
    return "Field 'reflection' must be a string.";
  }

  return null;
}

const { calculateDailySummary, calculateWeeklySummary, parseIsoWeek } = require("./lib/summary");
const { calculateHistory } = require("./lib/history");
const { filterGoalsByDate, isValidDateValue } = require("./lib/goals");
const { validateGoalPayload } = require("./lib/validation");
const { localDateValue } = require("./lib/date-validation");
const { calculatePilotSummary, isStandardTwoWeekPilot } = require("./lib/pilot");
const { validatePilotReviewPayload, upsertPilotReview } = require("./lib/pilot-review");
const { normalizeAcceptanceTests, validateAcceptanceTestResults, allAcceptanceTestsPassed } = require("./lib/acceptance-tests");
const { calculateDayClosureState, createDayClosure } = require("./lib/day-closure");
const { validatePlanningQualityPayload } = require("./lib/planning-quality");
const { isCompletedGoal, validatePostCompletionMutationPayload } = require("./lib/historical-integrity");
const { getDailyGoalLimitState } = require("./lib/daily-goal-limit");
const { normalizeGoalType, validateSoftwareAcceptanceRequirement } = require("./lib/goal-type");

app.get("/api/goals", async (req, res, next) => {
  try {
    if (req.query.date === undefined) {
      return res.json({ goals: await readGoals() });
    }
    const date = typeof req.query.date === "string" ? req.query.date.trim() : "";

    if (!isValidDateValue(date)) {
      return res.status(400).json({ error: "Query parameter 'date' must contain a valid date." });
    }

    res.json({ goals: filterGoalsByDate(await readGoals(), date) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/daily-summary", async (req, res, next) => {
  try {
    const date = typeof req.query.date === "string" ? req.query.date.trim() : "";

    if (!isValidDateValue(date)) {
      return res.status(400).json({ error: "Query parameter 'date' must contain a valid date." });
    }

    const goals = await readGoals();
    res.json({ summary: calculateDailySummary(goals, date) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/weekly-summary", async (req, res, next) => {
  try {
    const week = typeof req.query.week === "string" ? req.query.week.trim() : "";
    const bounds = parseIsoWeek(week);

    if (!bounds) {
      return res.status(400).json({ error: "Query parameter 'week' must contain a valid ISO week (YYYY-Www)." });
    }

    const goals = await readGoals();
    res.json({ summary: calculateWeeklySummary(goals, week) });
  } catch (error) {
    next(error);
  }
});


app.get("/api/pilot-summary", async (req, res, next) => {
  try {
    const startDate = typeof req.query.startDate === "string" ? req.query.startDate.trim() : "";
    const endDate = typeof req.query.endDate === "string" ? req.query.endDate.trim() : "";

    if (!isValidDateValue(startDate) || !isValidDateValue(endDate)) {
      return res.status(400).json({ error: "Query parameters 'startDate' and 'endDate' must contain valid dates." });
    }

    if (startDate > endDate) {
      return res.status(400).json({ error: "Pilot start date must not be after end date." });
    }

    const goals = await readGoals();
    res.json({ summary: calculatePilotSummary(goals, startDate, endDate) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/pilot-review", async (req, res, next) => {
  try {
    const startDate = typeof req.query.startDate === "string" ? req.query.startDate.trim() : "";
    const endDate = typeof req.query.endDate === "string" ? req.query.endDate.trim() : "";

    if (!isValidDateValue(startDate) || !isValidDateValue(endDate) || startDate > endDate) {
      return res.status(400).json({ error: "A valid pilot date range is required." });
    }

    const reviews = await readPilotReviews();
    const review = reviews.find((item) => item.startDate === startDate && item.endDate === endDate) || null;
    res.json({ review });
  } catch (error) {
    next(error);
  }
});

app.post("/api/pilot-review", serialized(async (req, res, next) => {
  try {
    const startDate = typeof req.body.startDate === "string" ? req.body.startDate.trim() : "";
    const endDate = typeof req.body.endDate === "string" ? req.body.endDate.trim() : "";

    if (!isValidDateValue(startDate) || !isValidDateValue(endDate) || startDate > endDate) {
      return res.status(400).json({ error: "A valid pilot date range is required." });
    }

    const validation = validatePilotReviewPayload(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        error: "Bitte den Pilotabschluss vollständig und gültig ausfüllen.",
        fieldErrors: validation.fieldErrors
      });
    }

    const reviews = await readPilotReviews();
    const existing = reviews.find((item) => item.startDate === startDate && item.endDate === endDate);

    if (existing?.finalizedAt) {
      return res.status(409).json({ error: "Dieser Pilot wurde bereits abgeschlossen und bleibt unverändert nachvollziehbar." });
    }

    const wantsFinalClosure = Boolean(validation.value.overallRating);
    if (wantsFinalClosure && !isStandardTwoWeekPilot(startDate, endDate)) {
      return res.status(400).json({ error: "Ein finaler Pilotabschluss ist nur für einen zusammenhängenden Zeitraum von 14 Kalendertagen möglich." });
    }

    if (wantsFinalClosure) {
      if (endDate > localDateValue()) {
        return res.status(400).json({ error: "Ein Pilot kann nicht vor seinem Enddatum abgeschlossen werden." });
      }
      const periodGoals = (await readGoals()).filter(goal => goal.date >= startDate && goal.date <= endDate);
      if (!periodGoals.some(goal => completionStatuses.has(goal.status))) {
        return res.status(400).json({ error: "Ein Pilot benötigt mindestens ein bewertetes Ziel für den finalen Abschluss." });
      }
      if (periodGoals.some(goal => goal.status === "planned")) {
        return res.status(409).json({ error: "Alle geplanten Pilotziele müssen vor dem finalen Abschluss bewertet werden." });
      }
    }

    const now = new Date().toISOString();
    const review = {
      startDate,
      endDate,
      structureRating: validation.value.structureRating,
      traceabilityRating: validation.value.traceabilityRating,
      overallRating: validation.value.overallRating || existing?.overallRating || "",
      reflection: validation.value.reflection,
      conclusion: validation.value.reflection,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      finalizedAt: wantsFinalClosure ? now : (existing?.finalizedAt || null)
    };

    await writePilotReviews(upsertPilotReview(reviews, review));
    res.json({ review });
  } catch (error) {
    next(error);
  }
}));

app.get("/api/day-closure", serialized(async (req, res, next) => {
  try {
    const date = typeof req.query.date === "string" ? req.query.date.trim() : "";

    if (!isValidDateValue(date)) {
      return res.status(400).json({ error: "Query parameter 'date' must contain a valid date." });
    }

    const [goals, closures] = await Promise.all([readGoals(), readDayClosures()]);
    res.json({ dayClosure: calculateDayClosureState(goals, closures, date) });
  } catch (error) {
    next(error);
  }
}));

app.post("/api/day-closure", serialized(async (req, res, next) => {
  try {
    const date = typeof req.body.date === "string" ? req.body.date.trim() : "";

    if (!isValidDateValue(date)) {
      return res.status(400).json({ error: "Field 'date' must contain a valid date." });
    }

    const [goals, closures] = await Promise.all([readGoals(), readDayClosures()]);
    const current = calculateDayClosureState(goals, closures, date);

    if (current.isClosed) {
      return res.status(409).json({ error: "Dieser Tag wurde bereits abgeschlossen." });
    }

    if (current.total === 0) {
      return res.status(400).json({ error: "Ein Tag ohne Ziele kann nicht abgeschlossen werden." });
    }

    if (current.planned > 0) {
      return res.status(409).json({ error: "Alle geplanten Ziele müssen vor dem Tagesabschluss bewertet werden." });
    }

    const closure = createDayClosure(date);
    closures.push(closure);
    await writeDayClosures(closures);

    res.status(201).json({ dayClosure: calculateDayClosureState(goals, closures, date) });
  } catch (error) {
    next(error);
  }
}));

app.get("/api/history", async (req, res, next) => {
  try {
    const goals = await readGoals();
    res.json({ history: calculateHistory(goals) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/goals", serialized(async (req, res, next) => {
  try {
    const validation = validateGoalPayload(req.body);

    if (!validation.isValid) {
      return res.status(400).json({
        error: "Bitte korrigiere die markierten Pflichtfelder.",
        fieldErrors: validation.fieldErrors
      });
    }

    const acceptanceTests = normalizeAcceptanceTests(req.body.acceptanceTests);
    if (acceptanceTests === null) {
      return res.status(400).json({
        error: "Acceptance Tests müssen vollständig ausgefüllt sein."
      });
    }

    const goalType = normalizeGoalType(req.body.goalType);
    const acceptanceRequirementError = validateSoftwareAcceptanceRequirement(goalType, acceptanceTests);
    if (acceptanceRequirementError) {
      return res.status(400).json({ error: acceptanceRequirementError });
    }

    const [goals, closures] = await Promise.all([readGoals(), readDayClosures()]);

    if (closures.some((closure) => closure.date === req.body.date.trim())) {
      return res.status(409).json({
        error: "Für einen bereits abgeschlossenen Tag können keine neuen Ziele angelegt werden."
      });
    }

    const dailyLimit = getDailyGoalLimitState(goals, req.body.date.trim());
    if (dailyLimit.isLimitReached) {
      return res.status(409).json({
        error: "Für einen Arbeitstag können maximal drei SMART-Ziele angelegt werden.",
        dailyGoalLimit: dailyLimit
      });
    }

    const now = new Date().toISOString();

    const goal = {
      id: crypto.randomUUID(),
      goalType,
      date: req.body.date.trim(),
      title: req.body.title.trim(),
      specific: req.body.specific.trim(),
      measurable: req.body.measurable.trim(),
      attractive: req.body.attractive.trim(),
      realistic: req.body.realistic.trim(),
      terminated: req.body.terminated.trim(),
      acceptanceTests: acceptanceTests.map((test) => ({
        id: crypto.randomUUID(),
        ...test,
        result: null
      })),
      status: "planned",
      reflection: null,
      completedAt: null,
      planningQuality: null,
      planningQualityReason: null,
      planningQualityRatedAt: null,
      createdAt: now,
      updatedAt: now
    };

    goals.push(goal);
    await writeGoals(goals);

    res.status(201).json({ goal });
  } catch (error) {
    next(error);
  }
}));

app.post("/api/goals/:id/complete", serialized(async (req, res, next) => {
  try {
    const goals = await readGoals();
    const goal = goals.find((item) => item.id === req.params.id);

    if (!goal) {
      return res.status(404).json({
        error: "Goal not found."
      });
    }

    if (isCompletedGoal(goal)) {
      return res.status(409).json({
        error: "Abgeschlossene Ziele sind unveränderbar und können nicht erneut abgeschlossen werden."
      });
    }

    const validationError = validateCompletionPayload(req.body);

    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const acceptanceTests = Array.isArray(goal.acceptanceTests) ? goal.acceptanceTests : [];
    const testValidation = validateAcceptanceTestResults(acceptanceTests, req.body.testResults);

    if (!testValidation.isValid) {
      return res.status(400).json({ error: testValidation.error });
    }

    if (req.body.status === "completed" && !allAcceptanceTestsPassed(testValidation.results)) {
      return res.status(400).json({
        error: "Ein Ziel mit fehlgeschlagenen Acceptance Tests kann nicht als erreicht abgeschlossen werden."
      });
    }

    const now = new Date().toISOString();
    const reflection = typeof req.body.reflection === "string"
      ? req.body.reflection.trim()
      : "";

    if (acceptanceTests.length > 0) {
      const resultById = new Map(testValidation.results.map((item) => [item.id, item.result]));
      goal.acceptanceTests = acceptanceTests.map((test) => ({
        ...test,
        result: resultById.get(test.id)
      }));
    }

    goal.status = req.body.status;
    goal.reflection = req.body.status === "completed" ? null : (reflection || null);
    goal.completedAt = now;
    goal.updatedAt = now;

    await writeGoals(goals);

    res.json({ goal });
  } catch (error) {
    next(error);
  }
}));

app.post("/api/goals/:id/planning-quality", serialized(async (req, res, next) => {
  try {
    const mutationValidation = validatePostCompletionMutationPayload(req.body, [
      "planningQuality",
      "planningQualityReason"
    ]);

    if (!mutationValidation.isValid) {
      return res.status(400).json({ error: mutationValidation.error });
    }

    const validation = validatePlanningQualityPayload(req.body);

    if (!validation.isValid) {
      return res.status(400).json({ error: validation.error });
    }

    const goals = await readGoals();
    const goal = goals.find((item) => item.id === req.params.id);

    if (!goal) {
      return res.status(404).json({ error: "Goal not found." });
    }

    if (goal.status === "planned") {
      return res.status(409).json({ error: "Die Planungsqualität kann erst nach Abschluss des Ziels bewertet werden." });
    }

    if (goal.planningQuality) {
      return res.status(409).json({ error: "Die Planungsqualität wurde bereits bewertet und kann nicht mehr verändert werden." });
    }

    const now = new Date().toISOString();
    goal.planningQuality = validation.value.planningQuality;
    goal.planningQualityReason = validation.value.planningQualityReason;
    goal.planningQualityRatedAt = now;
    goal.updatedAt = now;

    await writeGoals(goals);
    res.json({ goal });
  } catch (error) {
    next(error);
  }
}));


app.all("/api/goals/:id", async (req, res, next) => {
  if (!["PUT", "PATCH", "DELETE"].includes(req.method)) {
    return next();
  }

  try {
    const goals = await readGoals();
    const goal = goals.find((item) => item.id === req.params.id);

    if (!goal) {
      return res.status(404).json({ error: "Goal not found." });
    }

    if (isCompletedGoal(goal)) {
      return res.status(409).json({
        error: "Abgeschlossene Ziele sind unveränderbar und können nicht nachträglich bearbeitet werden."
      });
    }

    return res.status(405).json({
      error: "Direkte Zielbearbeitung wird nicht unterstützt."
    });
  } catch (error) {
    next(error);
  }
});

app.use("/api", (req, res) => res.status(404).json({ error: "API endpoint not found." }));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const clientErrors = {
    "entity.parse.failed": [400, "Invalid JSON request body."],
    "entity.too.large": [413, "Request body too large."],
    "encoding.unsupported": [415, "Unsupported request encoding."],
    "charset.unsupported": [415, "Unsupported request charset."],
    "request.aborted": [400, "Request aborted."],
    "request.size.invalid": [400, "Invalid request size."]
  };
  const clientError = Object.hasOwn(clientErrors, error.type) ? clientErrors[error.type] : null;
  if (clientError) return res.status(clientError[0]).json({ error: clientError[1] });
  if (error instanceof URIError && error.status === 400) {
    return res.status(400).json({ error: "Invalid request URL." });
  }
  console.error(error);
  res.status(500).json({ error: "Internal server error." });
});

if (require.main === module) {
  Promise.resolve().then(() => {
    if (!Number.isInteger(PORT) || PORT < 0 || PORT > 65535 || process.env.PORT === "") {
      throw new Error("PORT must be an integer between 0 and 65535.");
    }
    return ensureDataFile();
  })
    .then(() => {
      const server = app.listen(PORT, HOST, () => {
        console.log(`SMART Daily running at http://${HOST.includes(":") ? `[${HOST}]` : HOST}:${server.address().port}`);
      });
      server.on("error", (error) => {
        console.error(`Failed to listen: ${error.message}`);
        process.exitCode = 1;
      });
    })
    .catch((error) => {
      console.error(`Failed to start SMART Daily: ${error.message}`);
      process.exit(1);
    });
}

module.exports = { app };
