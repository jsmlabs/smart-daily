const assert = require("assert");
const { calculatePilotSummary, countWeekdays } = require("../lib/pilot");

const goals = [
  { id: "before", date: "2026-08-09", status: "completed" },
  { id: "start-completed", date: "2026-08-10", status: "completed", planningQuality: "good" },
  { id: "same-day-partial", date: "2026-08-10", status: "partially_completed", planningQuality: "partly" },
  { id: "planned", date: "2026-08-11", status: "planned" },
  { id: "failed", date: "2026-08-12", status: "not_completed", planningQuality: "poor" },
  { id: "end-completed", date: "2026-08-21", status: "completed" },
  { id: "weekend", date: "2026-08-15", status: "completed", planningQuality: "good" },
  { id: "after", date: "2026-08-22", status: "not_completed" }
];

assert.strictEqual(countWeekdays("2026-08-10", "2026-08-21"), 10);
assert.strictEqual(countWeekdays("2026-08-15", "2026-08-16"), 0);

const empty = calculatePilotSummary(goals, "2026-09-01", "2026-09-14");
assert.deepStrictEqual(empty, {
  startDate: "2026-09-01",
  endDate: "2026-09-14",
  total: 0,
  planned: 0,
  completed: 0,
  partiallyCompleted: 0,
  notCompleted: 0,
  completedTotal: 0,
  achievementRate: 0,
  usedDays: 0,
  plannedWorkdays: 10,
  usedWorkdays: 0,
  usageRate: 0,
  planningQuality: {
    ratedTotal: 0,
    good: 0,
    partly: 0,
    poor: 0,
    notRated: 0
  }
});

const summary = calculatePilotSummary(goals, "2026-08-10", "2026-08-21");
assert.strictEqual(summary.total, 6);
assert.strictEqual(summary.completed, 3);
assert.strictEqual(summary.partiallyCompleted, 1);
assert.strictEqual(summary.notCompleted, 1);
assert.strictEqual(summary.planned, 1);
assert.strictEqual(summary.completedTotal, 5);
assert.strictEqual(summary.achievementRate, 60);
assert.strictEqual(summary.usedDays, 5);
assert.strictEqual(summary.plannedWorkdays, 10);
assert.strictEqual(summary.usedWorkdays, 4);
assert.strictEqual(summary.usageRate, 40);
assert.deepStrictEqual(summary.planningQuality, {
  ratedTotal: 4,
  good: 2,
  partly: 1,
  poor: 1,
  notRated: 1
});

// Boundaries are inclusive and outside goals are excluded.
assert.strictEqual(summary.total, goals.filter((goal) => goal.date >= "2026-08-10" && goal.date <= "2026-08-21").length);

// Multiple goals on one day count as one used day and one used workday.
const sameDay = calculatePilotSummary(goals, "2026-08-10", "2026-08-10");
assert.strictEqual(sameDay.total, 2);
assert.strictEqual(sameDay.usedDays, 1);
assert.strictEqual(sameDay.usedWorkdays, 1);
assert.strictEqual(sameDay.plannedWorkdays, 1);
assert.strictEqual(sameDay.usageRate, 100);

// Weekend goals can be visible in the pilot but do not count as used workdays.
const weekend = calculatePilotSummary(goals, "2026-08-15", "2026-08-16");
assert.strictEqual(weekend.total, 1);
assert.strictEqual(weekend.usedDays, 1);
assert.strictEqual(weekend.usedWorkdays, 0);
assert.strictEqual(weekend.plannedWorkdays, 0);
assert.strictEqual(weekend.usageRate, 0);

// Planned goals count toward total/usage, not completion statuses or achievement rate.
const plannedOnly = calculatePilotSummary(goals, "2026-08-11", "2026-08-11");
assert.strictEqual(plannedOnly.total, 1);
assert.strictEqual(plannedOnly.planned, 1);
assert.strictEqual(plannedOnly.completedTotal, 0);
assert.strictEqual(plannedOnly.achievementRate, 0);
assert.strictEqual(plannedOnly.usedDays, 1);
assert.strictEqual(plannedOnly.usedWorkdays, 1);
assert.strictEqual(plannedOnly.usageRate, 100);
assert.deepStrictEqual(plannedOnly.planningQuality, { ratedTotal: 0, good: 0, partly: 0, poor: 0, notRated: 0 });

const qualityWindow = calculatePilotSummary(goals, "2026-08-10", "2026-08-12");
assert.deepStrictEqual(qualityWindow.planningQuality, { ratedTotal: 3, good: 1, partly: 1, poor: 1, notRated: 0 });

const notRatedOnly = calculatePilotSummary(goals, "2026-08-21", "2026-08-21");
assert.deepStrictEqual(notRatedOnly.planningQuality, { ratedTotal: 0, good: 0, partly: 0, poor: 0, notRated: 1 });

assert.throws(() => calculatePilotSummary(goals, "invalid", "2026-08-21"), /Invalid pilot date range/);
assert.throws(() => calculatePilotSummary(goals, "2026-08-22", "2026-08-21"), /must not be after/);

console.log("Pilot summary tests: PASS");
