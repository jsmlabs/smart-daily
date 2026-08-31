const assert = require("assert");
const { calculateHistory } = require("../lib/history");

function goal(overrides) {
  return {
    id: overrides.id,
    date: overrides.date,
    title: overrides.title || overrides.id,
    specific: "S",
    measurable: "M",
    attractive: "A",
    realistic: "R",
    terminated: `${overrides.date}T16:30`,
    status: overrides.status || "completed",
    reflection: overrides.reflection ?? null,
    completedAt: overrides.completedAt || `${overrides.date}T15:00:00.000Z`,
    createdAt: `${overrides.date}T08:00:00.000Z`,
    updatedAt: overrides.completedAt || `${overrides.date}T15:00:00.000Z`
  };
}

const goals = [
  goal({ id: "older", date: "2026-08-17", status: "completed" }),
  goal({ id: "newer-1", date: "2026-08-19", status: "partially_completed", reflection: "Teilweise" }),
  goal({ id: "newer-2", date: "2026-08-19", status: "not_completed", reflection: "Nicht erreicht", completedAt: "2026-08-19T16:00:00.000Z" }),
  goal({ id: "planned", date: "2026-08-20", status: "planned", completedAt: null })
];

const history = calculateHistory(goals);

assert.strictEqual(history.total, 3);
assert.deepStrictEqual(history.groups.map((group) => group.date), ["2026-08-19", "2026-08-17"]);
assert.strictEqual(history.groups[0].goals.length, 2);
assert.strictEqual(history.groups[0].goals[0].id, "newer-2");
assert.strictEqual(history.groups[0].goals[1].reflection, "Teilweise");
assert.strictEqual(history.groups[1].goals[0].status, "completed");
assert.ok(!history.groups.flatMap((group) => group.goals).some((item) => item.id === "planned"));

const sameDay = calculateHistory([
  goal({ id: "a", date: "2026-08-18", completedAt: "2026-08-18T12:00:00.000Z" }),
  goal({ id: "b", date: "2026-08-18", completedAt: "2026-08-18T15:00:00.000Z" })
]);
assert.deepStrictEqual(sameDay.groups[0].goals.map((item) => item.id), ["b", "a"]);

const empty = calculateHistory([goal({ id: "planned-only", date: "2026-08-19", status: "planned", completedAt: null })]);
assert.strictEqual(empty.total, 0);
assert.deepStrictEqual(empty.groups, []);

const withPlanningQuality = calculateHistory([
  goal({ id: "rated", date: "2026-08-21", status: "completed" })
]);
withPlanningQuality.groups[0].goals[0].planningQuality = "good";
withPlanningQuality.groups[0].goals[0].planningQualityReason = "Realistisch geplant.";
assert.strictEqual(withPlanningQuality.groups[0].goals[0].planningQuality, "good");
assert.strictEqual(withPlanningQuality.groups[0].goals[0].planningQualityReason, "Realistisch geplant.");

console.log("History tests: PASS");
