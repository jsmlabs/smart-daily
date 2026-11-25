const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { once } = require("node:events");
const http = require("node:http");
const { spawn } = require("node:child_process");

const goal = { goalType: "general", date: "2020-02-29", title: "Test", specific: "S", measurable: "M",
  attractive: "A", realistic: "R", terminated: "2020-02-29T16:30" };
const review = { startDate: "2020-02-17", endDate: "2020-03-01", structureRating: "yes",
  traceabilityRating: "yes", overallRating: "improved", reflection: "Test" };

async function main() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "smart-daily-hardening-"));
  process.env.SMART_DAILY_DATA_DIR = root;
  const { app } = require("../server");
  const server = app.listen(0, "127.0.0.1");
  let checks = 0;
  try {
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;
    async function request(route, expected, options = {}) {
      const res = await fetch(base + route, options);
      assert.equal(res.status, expected, `${options.method || "GET"} ${route}`);
      assert.equal(res.headers.get("x-powered-by"), null);
      assert.match(res.headers.get("content-type"), /application\/json/);
      const data = await res.json();
      if (expected >= 400) assert.equal(typeof data.error, "string");
      checks++;
      return data;
    }
    const raw = (body, type = "application/json") => ({ method: "POST", headers: { "Content-Type": type }, body });
    const post = (route, expected, body) => request(route, expected, raw(JSON.stringify(body)));
    for (const date of ["2026-02-31", "2025-02-29", "2026-04-31", "2026-13-01", "0000-01-01"]) {
      for (const endpoint of ["goals", "daily-summary", "day-closure"]) await request(`/${endpoint}?date=${date}`, 400);
      for (const endpoint of ["pilot-summary", "pilot-review"]) await request(`/${endpoint}?startDate=${date}&endDate=2026-12-31`, 400);
      await post("/day-closure", 400, { date });
      await post("/goals", 400, { ...goal, date });
    }
    // Node fetch may rewrite Host; use a raw HTTP request to exercise the real header.
    const rebindingResponse = await new Promise((resolve, reject) => {
      http.get(base + "/goals", { headers: { Host: "untrusted.example" } }, (res) => {
        res.resume();
        res.once("end", () => resolve(res.statusCode));
      }).once("error", reject);
    });
    assert.equal(rebindingResponse, 403);
    checks++;
    await request("/goals", 403, { headers: { Origin: "https://untrusted.example" } });
    await request("/goals", 403, { headers: { Origin: "null" } });
    await request("/goals", 200, { headers: { Origin: new URL(base).origin } });
    await request("/goals", 403, { ...raw(JSON.stringify(goal)), headers: { "Content-Type": "application/json", Origin: "https://untrusted.example" } });
    const protectedResponse = await fetch(base + "/goals");
    assert.equal(protectedResponse.headers.get("cache-control"), "no-store");
    assert.equal(protectedResponse.headers.get("x-content-type-options"), "nosniff");
    assert.equal(protectedResponse.headers.get("x-frame-options"), "DENY");
    assert.equal(protectedResponse.headers.get("referrer-policy"), "no-referrer");
    await protectedResponse.json();
    const overlong = await post("/goals", 400, { ...goal, title: "x".repeat(161) });
    assert.ok(overlong.fieldErrors.title);
    await request("/goals?date=", 400);
    await request("/goals?date=2020-02-29&date=2020-02-28", 400);
    await request("/weekly-summary?week=2021-W53", 400);
    await request("/weekly-summary?week=2020-W53", 200);
    for (const terminated of ["2020-02-29", "2020-02-30T16:30", "2020-02-29T24:00", "2020-02-29T16:60", "2020-02-28T16:30", "2020-02-29T16:30+25:00", "February 29 2020 16:30"]) {
      const result = await post("/goals", 400, { ...goal, terminated });
      assert(result.fieldErrors.terminated);
    }
    for (const endpoint of ["/goals", "/day-closure", "/pilot-review", "/goals/x/complete", "/goals/x/planning-quality"]) {
      await request(endpoint, 400, raw("{"));
      await request(endpoint, 400, raw("null"));
      await request(endpoint, 400, raw("[]"));
      await request(endpoint, 415, raw("{}", "text/plain"));
    }
    await request("/goals", 413, raw(JSON.stringify({ x: "x".repeat(105000) })));
    await request("/missing-endpoint", 404);
    assert.deepEqual((await request("/goals", 200)).goals, []);
    await post("/pilot-review", 400, { ...review, startDate: "9999-01-01", endDate: "9999-01-14" });
    await post("/pilot-review", 400, review);
    await post("/pilot-review", 200, { ...review, overallRating: "" });
    const first = (await post("/goals", 201, goal)).goal;
    await post("/pilot-review", 400, review);
    await post(`/goals/${first.id}/complete`, 200, { status: "completed" });
    const second = (await post("/goals", 201, { ...goal, terminated: "2020-03-01T09:00:00+01:00" })).goal;
    await post("/pilot-review", 409, review);
    await post(`/goals/${second.id}/complete`, 200, { status: "partially_completed" });
    assert((await post("/pilot-review", 200, review)).review.finalizedAt);
    await post("/pilot-review", 409, review);
    await request("/daily-summary?date=2020-02-29", 200);
    await request("/goals?date=2020-02-29", 200);
    await request("/pilot-summary?startDate=2020-02-17&endDate=2020-03-01", 200);
    // Verify that actual filesystem failures do not expose paths or exception details.
    const primary = path.join(root, "goals.json");
    const before = await fs.readFile(primary);
    await fs.writeFile(primary, "broken JSON");
    assert.deepEqual(await request("/goals", 500), { error: "Internal server error." });
    await fs.writeFile(primary, before);
    assert.equal((await request("/goals", 200)).goals.length, 2);
    console.log(`Backend HTTP hardening: PASS (${checks} HTTP requests)`);
  } finally {
    await new Promise(resolve => server.close(resolve));
    await fs.rm(root, { recursive: true, force: true });
  }
}

async function verifyStartup() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "smart-daily-bind-"));
  const env = { ...process.env, SMART_DAILY_DATA_DIR: root, PORT: "0" };
  delete env.HOST;
  const child = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], { env, stdio: ["ignore", "pipe", "pipe"] });
  try {
    const url = await new Promise((resolve, reject) => {
      let output = "";
      const timer = setTimeout(() => reject(new Error("Startup timeout")), 5000);
      child.stdout.on("data", chunk => {
        output += chunk;
        const match = /running at (http:\/\/127\.0\.0\.1:\d+)/.exec(output);
        if (match) { clearTimeout(timer); resolve(match[1]); }
      });
      child.once("error", error => { clearTimeout(timer); reject(error); });
      child.once("exit", code => { clearTimeout(timer); reject(new Error(`Server exited: ${code}`)); });
    });
    assert.equal((await fetch(`${url}/api/goals`)).status, 200);
    // On Linux, inspect the kernel's actual listening address for the child port.
    if (process.platform === "linux") {
      const port = Number(new URL(url).port).toString(16).toUpperCase().padStart(4, "0");
      const tcp = await fs.readFile("/proc/net/tcp", "utf8");
      const listeners = tcp.split("\n").map(line => line.trim().split(/\s+/)).filter(fields => fields[1]?.endsWith(`:${port}`) && fields[3] === "0A");
      assert(listeners.length > 0);
      assert(listeners.every(fields => fields[1] === `0100007F:${port}`));
    }
    console.log("Startup loopback binding: PASS");
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const closed = once(child, "exit");
      child.kill();
      await closed;
    }
    await fs.rm(root, { recursive: true, force: true });
  }
}

main().then(verifyStartup).catch(error => { console.error(error); process.exitCode = 1; });
