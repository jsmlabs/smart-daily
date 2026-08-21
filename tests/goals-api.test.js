const assert = require("assert");
const { filterGoalsByDate, isValidDateValue } = require("../lib/goals");

const goals = [
  { id: "a", date: "2026-08-19" },
  { id: "b", date: "2026-08-18" },
  { id: "c", date: "2026-08-19" }
];

assert.strictEqual(isValidDateValue("2026-08-19"), true);
assert.strictEqual(isValidDateValue("invalid"), false);
assert.deepStrictEqual(filterGoalsByDate(goals, "2026-08-19").map((goal) => goal.id), ["a", "c"]);
assert.strictEqual(filterGoalsByDate(goals, "").length, 3);
assert.throws(() => filterGoalsByDate(goals, "invalid"), /Invalid date/);

console.log("Goals filtering tests: PASS");
