const assert = require("assert");
const { calculatePilotSummary } = require("../lib/pilot");

const goals = [
  { id: "before", date: "2026-08-09", status: "completed" },
  { id: "start-completed", date: "2026-08-10", status: "completed" },
  { id: "same-day-partial", date: "2026-08-10", status: "partially_completed" },
  { id: "planned", date: "2026-08-11", status: "planned" },
  { id: "failed", date: "2026-08-12", status: "not_completed" },
  { id: "end-completed", date: "2026-08-21", status: "completed" },
  { id: "after", date: "2026-08-22", status: "not_completed" }
];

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
  usedDays: 0
});

const summary = calculatePilotSummary(goals, "2026-08-10", "2026-08-21");
assert.strictEqual(summary.total, 5);
assert.strictEqual(summary.completed, 2);
assert.strictEqual(summary.partiallyCompleted, 1);
assert.strictEqual(summary.notCompleted, 1);
assert.strictEqual(summary.planned, 1);
assert.strictEqual(summary.completedTotal, 4);
assert.strictEqual(summary.achievementRate, 50);
assert.strictEqual(summary.usedDays, 4);

// Boundaries are inclusive and outside goals are excluded.
assert.strictEqual(summary.total, goals.filter((goal) => goal.date >= "2026-08-10" && goal.date <= "2026-08-21").length);

// Multiple goals on one day count as one used day.
const sameDay = calculatePilotSummary(goals, "2026-08-10", "2026-08-10");
assert.strictEqual(sameDay.total, 2);
assert.strictEqual(sameDay.usedDays, 1);

// Planned goals count toward total/usage, not completion statuses or achievement rate.
const plannedOnly = calculatePilotSummary(goals, "2026-08-11", "2026-08-11");
assert.strictEqual(plannedOnly.total, 1);
assert.strictEqual(plannedOnly.planned, 1);
assert.strictEqual(plannedOnly.completedTotal, 0);
assert.strictEqual(plannedOnly.achievementRate, 0);
assert.strictEqual(plannedOnly.usedDays, 1);

assert.throws(() => calculatePilotSummary(goals, "invalid", "2026-08-21"), /Invalid pilot date range/);
assert.throws(() => calculatePilotSummary(goals, "2026-08-22", "2026-08-21"), /must not be after/);

console.log("Pilot summary tests: PASS");
