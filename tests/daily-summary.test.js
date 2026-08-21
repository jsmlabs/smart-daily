const assert = require("assert");
const { calculateDailySummary } = require("../lib/summary");

function goal(date, status) {
  return { date, status };
}

const date = "2026-08-17";

assert.deepStrictEqual(calculateDailySummary([], date), {
  date,
  total: 0,
  planned: 0,
  completed: 0,
  partiallyCompleted: 0,
  notCompleted: 0,
  completedTotal: 0,
  completionRate: 0
});

assert.deepStrictEqual(calculateDailySummary([
  goal(date, "planned"),
  goal(date, "planned")
], date), {
  date,
  total: 2,
  planned: 2,
  completed: 0,
  partiallyCompleted: 0,
  notCompleted: 0,
  completedTotal: 0,
  completionRate: 0
});

assert.strictEqual(calculateDailySummary([goal(date, "completed")], date).completionRate, 100);
assert.strictEqual(calculateDailySummary([goal(date, "partially_completed")], date).completionRate, 50);
assert.strictEqual(calculateDailySummary([goal(date, "not_completed")], date).completionRate, 0);

const mixed = calculateDailySummary([
  goal(date, "completed"),
  goal(date, "partially_completed"),
  goal(date, "not_completed"),
  goal(date, "planned"),
  goal("2026-08-16", "completed")
], date);

assert.deepStrictEqual(mixed, {
  date,
  total: 4,
  planned: 1,
  completed: 1,
  partiallyCompleted: 1,
  notCompleted: 1,
  completedTotal: 3,
  completionRate: 50
});

const original = calculateDailySummary([
  goal(date, "planned"),
  goal(date, "completed")
], date);
const afterCompletion = calculateDailySummary([
  goal(date, "completed"),
  goal(date, "completed")
], date);

assert.strictEqual(original.planned, 1);
assert.strictEqual(original.completed, 1);
assert.strictEqual(afterCompletion.planned, 0);
assert.strictEqual(afterCompletion.completed, 2);
assert.strictEqual(afterCompletion.completionRate, 100);

console.log("Daily summary tests: PASS");
