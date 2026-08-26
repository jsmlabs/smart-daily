const assert = require("assert");
const { calculateDayClosureState, createDayClosure } = require("../lib/day-closure");

const goals = [
  { id: "a", date: "2026-08-26", status: "completed" },
  { id: "b", date: "2026-08-26", status: "partially_completed" },
  { id: "c", date: "2026-08-26", status: "not_completed" },
  { id: "d", date: "2026-08-26", status: "planned" },
  { id: "e", date: "2026-08-25", status: "completed" }
];

const open = calculateDayClosureState(goals, [], "2026-08-26");
assert.strictEqual(open.total, 4);
assert.strictEqual(open.completed, 1);
assert.strictEqual(open.partiallyCompleted, 1);
assert.strictEqual(open.notCompleted, 1);
assert.strictEqual(open.planned, 1);
assert.strictEqual(open.isClosed, false);
assert.strictEqual(open.closedAt, null);
assert.strictEqual(open.canClose, false);

const readyGoals = goals.filter((goal) => goal.id !== "d");
const ready = calculateDayClosureState(readyGoals, [], "2026-08-26");
assert.strictEqual(ready.total, 3);
assert.strictEqual(ready.planned, 0);
assert.strictEqual(ready.canClose, true);

const empty = calculateDayClosureState([], [], "2026-08-26");
assert.strictEqual(empty.total, 0);
assert.strictEqual(empty.canClose, false);
assert.strictEqual(empty.isClosed, false);

const closure = createDayClosure("2026-08-26", "2026-08-26T13:00:00.000Z");
assert.deepStrictEqual(closure, {
  date: "2026-08-26",
  closedAt: "2026-08-26T13:00:00.000Z"
});

const closed = calculateDayClosureState(readyGoals, [closure], "2026-08-26");
assert.strictEqual(closed.isClosed, true);
assert.strictEqual(closed.canClose, false);
assert.strictEqual(closed.closedAt, "2026-08-26T13:00:00.000Z");
assert.strictEqual(calculateDayClosureState(readyGoals, [closure], "2026-08-25").isClosed, false);

console.log("Day closure tests: PASS");
