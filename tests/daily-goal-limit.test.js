const assert = require("assert");
const {
  DAILY_GOAL_LIMIT,
  countGoalsForDate,
  getDailyGoalLimitState
} = require("../lib/daily-goal-limit");

const goals = [
  { id: "a", date: "2026-09-03", status: "planned" },
  { id: "b", date: "2026-09-03", status: "completed" },
  { id: "c", date: "2026-09-03", status: "not_completed" },
  { id: "d", date: "2026-09-04", status: "partially_completed" }
];

assert.strictEqual(DAILY_GOAL_LIMIT, 3);
assert.strictEqual(countGoalsForDate(goals, "2026-09-03"), 3);
assert.strictEqual(countGoalsForDate(goals, "2026-09-04"), 1);
assert.strictEqual(countGoalsForDate([], "2026-09-03"), 0);
assert.strictEqual(countGoalsForDate(null, "2026-09-03"), 0);

assert.deepStrictEqual(getDailyGoalLimitState([], "2026-09-03"), {
  count: 0,
  limit: 3,
  remaining: 3,
  isLimitReached: false
});

assert.deepStrictEqual(getDailyGoalLimitState(goals.slice(0, 2), "2026-09-03"), {
  count: 2,
  limit: 3,
  remaining: 1,
  isLimitReached: false
});

assert.deepStrictEqual(getDailyGoalLimitState(goals, "2026-09-03"), {
  count: 3,
  limit: 3,
  remaining: 0,
  isLimitReached: true
});

const historicalOverflow = [...goals, { id: "e", date: "2026-09-03", status: "completed" }];
assert.deepStrictEqual(getDailyGoalLimitState(historicalOverflow, "2026-09-03"), {
  count: 4,
  limit: 3,
  remaining: 0,
  isLimitReached: true
});
assert.strictEqual(historicalOverflow.length, 5, "Existing historical goals must remain untouched.");

console.log("Daily goal limit tests: PASS");
