const assert = require("assert");
const { calculateWeeklySummary, parseIsoWeek } = require("../lib/summary");

function goal(date, status) {
  return { date, status };
}

const week = "2026-W34";
const bounds = parseIsoWeek(week);
assert.deepStrictEqual(bounds, {
  week,
  startDate: "2026-08-17",
  endDate: "2026-08-23"
});

const empty = calculateWeeklySummary([], week);
assert.strictEqual(empty.total, 0);
assert.strictEqual(empty.completedTotal, 0);
assert.strictEqual(empty.completionRate, 0);
assert.strictEqual(empty.days.length, 7);
assert.ok(empty.days.every((day) => day.total === 0));

const singleDay = calculateWeeklySummary([
  goal("2026-08-18", "completed"),
  goal("2026-08-18", "planned")
], week);
assert.strictEqual(singleDay.total, 2);
assert.strictEqual(singleDay.completed, 1);
assert.strictEqual(singleDay.planned, 1);
assert.strictEqual(singleDay.completionRate, 100);
assert.strictEqual(singleDay.days.find((day) => day.date === "2026-08-18").total, 2);
assert.strictEqual(singleDay.days.find((day) => day.date === "2026-08-17").total, 0);

const multipleDays = calculateWeeklySummary([
  goal("2026-08-17", "completed"),
  goal("2026-08-18", "partially_completed"),
  goal("2026-08-19", "not_completed"),
  goal("2026-08-20", "planned"),
  goal("2026-08-16", "completed"),
  goal("2026-08-24", "completed")
], week);

assert.strictEqual(multipleDays.total, 4);
assert.strictEqual(multipleDays.planned, 1);
assert.strictEqual(multipleDays.completed, 1);
assert.strictEqual(multipleDays.partiallyCompleted, 1);
assert.strictEqual(multipleDays.notCompleted, 1);
assert.strictEqual(multipleDays.completedTotal, 3);
assert.strictEqual(multipleDays.completionRate, 50);
assert.strictEqual(multipleDays.days.find((day) => day.date === "2026-08-17").completionRate, 100);
assert.strictEqual(multipleDays.days.find((day) => day.date === "2026-08-18").completionRate, 50);
assert.strictEqual(multipleDays.days.find((day) => day.date === "2026-08-19").completionRate, 0);
assert.strictEqual(multipleDays.days.find((day) => day.date === "2026-08-20").planned, 1);

const weighted = calculateWeeklySummary([
  goal("2026-08-17", "completed"),
  goal("2026-08-17", "completed"),
  goal("2026-08-17", "completed"),
  goal("2026-08-18", "not_completed")
], week);
assert.strictEqual(weighted.days[0].completionRate, 100);
assert.strictEqual(weighted.days[1].completionRate, 0);
assert.strictEqual(weighted.completionRate, 75);

const beforeCompletion = calculateWeeklySummary([
  goal("2026-08-18", "planned"),
  goal("2026-08-18", "completed")
], week);
const afterCompletion = calculateWeeklySummary([
  goal("2026-08-18", "partially_completed"),
  goal("2026-08-18", "completed")
], week);
assert.strictEqual(beforeCompletion.planned, 1);
assert.strictEqual(beforeCompletion.completionRate, 100);
assert.strictEqual(afterCompletion.planned, 0);
assert.strictEqual(afterCompletion.partiallyCompleted, 1);
assert.strictEqual(afterCompletion.completionRate, 75);

assert.strictEqual(parseIsoWeek("2026-W00"), null);
assert.strictEqual(parseIsoWeek("invalid"), null);

assert.deepStrictEqual(parseIsoWeek("0001-W01"), { week: "0001-W01", startDate: "0001-01-01", endDate: "0001-01-07" });
assert.deepStrictEqual(parseIsoWeek("0099-W01"), { week: "0099-W01", startDate: "0098-12-29", endDate: "0099-01-04" });
assert.strictEqual(parseIsoWeek("0000-W01"), null);
assert.strictEqual(parseIsoWeek("9999-W52"), null);
console.log("Weekly summary tests: PASS");
