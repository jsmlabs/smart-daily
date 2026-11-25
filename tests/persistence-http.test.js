const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { once } = require("node:events");

function goal(date, title) {
  return { goalType: "general", date, title, specific: "specific", measurable: "measurable",
    attractive: "attractive", realistic: "realistic", terminated: `${date}T16:30` };
}

async function main() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "smart-daily-http-"));
  process.env.SMART_DAILY_DATA_DIR = root;
  const { app } = require("../server");
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;
    async function request(route, body) {
      const response = await fetch(`${base}${route}`, body === undefined ? {} : {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
      });
      return { status: response.status, body: await response.json() };
    }
    const create = (date, title) => request("/goals", goal(date, title));
    const complete = id => request(`/goals/${id}/complete`, { status: "completed" });
    const statuses = results => results.map(result => result.status).sort((a, b) => a - b);

    const day = "2026-11-25";
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) => create(day, `same day ${i}`)));
    assert.deepEqual(statuses(results), [201, 201, 201, 409, 409, 409, 409, 409, 409, 409]);
    const accepted = results.filter(result => result.status === 201).map(result => result.body.goal.id).sort();
    const saved = await request(`/goals?date=${day}`);
    assert.deepEqual(saved.body.goals.map(item => item.id).sort(), accepted);

    const other = await Promise.all(Array.from({ length: 10 }, (_, i) =>
      create(`2026-12-${String(i + 1).padStart(2, "0")}`, `other day ${i}`)));
    assert(other.every(result => result.status === 201));
    const all = await request("/goals");
    assert.equal(all.body.goals.length, 13);
    assert.equal(new Set(all.body.goals.map(item => item.id)).size, 13);
    assert(other.every(result => all.body.goals.some(item => item.id === result.body.goal.id)));

    const duplicated = await Promise.all([complete(accepted[0]), complete(accepted[0])]);
    assert.deepEqual(statuses(duplicated), [200, 409]);
    const ratings = await Promise.all(["good", "poor"].map(planningQuality =>
      request(`/goals/${accepted[0]}/planning-quality`, { planningQuality })));
    assert.deepEqual(statuses(ratings), [200, 409]);
    assert.equal((await request(`/goals?date=${day}`)).body.goals.find(item => item.id === accepted[0]).planningQuality,
      ratings.find(result => result.status === 200).body.goal.planningQuality);
    assert.deepEqual(statuses(await Promise.all(accepted.slice(1).map(complete))), [200, 200]);
    assert.deepEqual(statuses(await Promise.all([1, 2].map(() => request("/day-closure", { date: day })))), [201, 409]);
    assert.equal((await create(day, "closed day")).status, 409);

    const raceDate = "2026-12-20";
    const raceGoal = await create(raceDate, "race original");
    assert.equal((await complete(raceGoal.body.goal.id)).status, 200);
    const [closure, extra] = await Promise.all([request("/day-closure", { date: raceDate }), create(raceDate, "race extra")]);
    assert((closure.status === 201 && extra.status === 409) || (closure.status === 409 && extra.status === 201));
    const state = (await request(`/day-closure?date=${raceDate}`)).body.dayClosure;
    assert(!(state.isClosed && state.planned > 0));
    const closures = JSON.parse(await fs.readFile(path.join(root, "day-closures.json"), "utf8"));
    assert.equal(closures.filter(item => item.date === day).length, 1);

    const pilotGoal = await create("2020-10-01", "pilot evidence");
    assert.equal(pilotGoal.status, 201);
    assert.equal((await complete(pilotGoal.body.goal.id)).status, 200);
    const review = { startDate: "2020-10-01", endDate: "2020-10-14", structureRating: "yes",
      traceabilityRating: "yes", overallRating: "improved", reflection: "test" };
    assert.deepEqual(statuses(await Promise.all([1, 2].map(() => request("/pilot-review", review)))), [200, 409]);
    const pilot = JSON.parse(await fs.readFile(path.join(root, "pilot-reviews.json"), "utf8"));
    assert.equal(pilot.length, 1);
    assert(pilot[0].finalizedAt);

    // An actual HTTP write failure must leave primary bytes untouched and the queue usable.
    const primary = path.join(root, "goals.json");
    const backup = path.join(root, "backups", "goals.json");
    const before = await fs.readFile(primary, "utf8");
    await fs.rm(backup);
    await fs.mkdir(backup);
    assert.equal((await create("2026-12-21", "failed backup")).status, 500);
    assert.equal(await fs.readFile(primary, "utf8"), before);
    await fs.rmdir(backup);
    assert.equal((await create("2026-12-21", "recovered queue")).status, 201);
    assert.equal(await fs.readFile(backup, "utf8"), before);
    console.log("HTTP persistence tests: PASS (daily limit, independent writes, immutable completion/rating, closure race, pilot, failure recovery)");
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await fs.rm(root, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
