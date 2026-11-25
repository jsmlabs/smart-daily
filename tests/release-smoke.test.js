const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const pkg = require('../package.json');
const lock = require('../package-lock.json');
const root = path.resolve(__dirname, '..');

async function start(data) {
  const child = spawn(process.execPath, ['server.js'], { cwd: root,
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', SMART_DAILY_DATA_DIR: data },
    stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    const url = await new Promise((resolve, reject) => {
      let stdout = '', stderr = '';
      const timer = setTimeout(() => reject(new Error('Startup timeout')), 10000);
      child.stdout.on('data', chunk => {
        stdout += chunk;
        const match = stdout.match(/running at (http:\/\/127\.0\.0\.1:\d+)/);
        if (match) { clearTimeout(timer); resolve(match[1]); }
      });
      child.stderr.on('data', chunk => { stderr += chunk; });
      child.once('error', err => { clearTimeout(timer); reject(err); });
      child.once('exit', code => { clearTimeout(timer); reject(new Error(`Startup exited ${code}: ${stderr}`)); });
    });
    return { child, url };
  } catch (error) {
    await stop(child);
    throw error;
  }
}
async function stop(child) {
  if (child && child.exitCode === null && child.signalCode === null) {
    const done = once(child, 'exit');
    child.kill();
    await done;
  }
}
async function main() {
  assert.equal(pkg.version, lock.version);
  assert.equal(pkg.version, lock.packages[''].version);
  const data = await fs.mkdtemp(path.join(os.tmpdir(), 'smart-daily-release-'));
  let server;
  let requests = 0;
  try {
    server = await start(data);
    async function call(route, expected, body) {
      const res = await fetch(server.url + route, { signal: AbortSignal.timeout(5000),
        ...(body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
      assert.equal(res.status, expected, route);
      requests++;
      return route.startsWith('/api/') ? res.json() : res.text();
    }
    const html = await call('/', 200);
    assert.ok(html.includes(`v${pkg.version}`) && html.includes(`<h2>${pkg.version}</h2>`));
    for (const asset of ['/app.js', '/markdown.js', '/styles.css']) assert.ok((await call(asset, 200)).length > 100);
    assert.deepEqual((await call('/api/goals', 200)).goals, []);
    const date = '2020-02-20';
    const payload = { goalType: 'software', date, title: 'Release smoke', specific: 'S', measurable: 'M', attractive: 'A', realistic: 'R', terminated: `${date}T16:30`,
      acceptanceTests: [{ initialState: 'Ready', action: 'Run', expectedResult: 'Pass' }] };
    const { goal } = await call('/api/goals', 201, payload);
    const id = goal.id, testId = goal.acceptanceTests[0].id;
    await call(`/api/goals/${id}/complete`, 400, { status: 'completed', testResults: [{ id: testId, result: 'failed' }] });
    await call(`/api/goals/${id}/complete`, 200, { status: 'completed', testResults: [{ id: testId, result: 'passed' }] });
    await call(`/api/goals/${id}/planning-quality`, 200, { planningQuality: 'good' });
    await call('/api/day-closure', 201, { date });
    const review = { startDate: '2020-02-17', endDate: '2020-03-01', structureRating: 'yes', traceabilityRating: 'yes', overallRating: 'improved', reflection: 'Verified' };
    assert.ok((await call('/api/pilot-review', 200, review)).review.finalizedAt);
    assert.equal((await call(`/api/daily-summary?date=${date}`, 200)).summary.completionRate, 100);
    assert.equal((await call('/api/weekly-summary?week=2020-W08', 200)).summary.completed, 1);
    assert.equal((await call('/api/pilot-summary?startDate=2020-02-17&endDate=2020-03-01', 200)).summary.completed, 1);
    assert.equal((await call('/api/history', 200)).history.total, 1);
    const before = await Promise.all(['goals.json','day-closures.json','pilot-reviews.json'].map(name => fs.readFile(path.join(data, name))));
    await stop(server.child);
    server = await start(data);
    const saved = (await call(`/api/goals?date=${date}`, 200)).goals;
    assert.equal(saved.length, 1);
    assert.equal(saved[0].id, id);
    assert.equal(saved[0].planningQuality, 'good');
    assert.equal(saved[0].acceptanceTests[0].result, 'passed');
    assert.equal((await call(`/api/day-closure?date=${date}`, 200)).dayClosure.isClosed, true);
    assert.ok((await call('/api/pilot-review?startDate=2020-02-17&endDate=2020-03-01', 200)).review.finalizedAt);
    await call('/api/goals', 409, payload);
    await call('/api/pilot-review', 409, review);
    const after = await Promise.all(['goals.json','day-closures.json','pilot-reviews.json'].map(name => fs.readFile(path.join(data, name))));
    assert.deepEqual(after, before);
    console.log(`Release smoke: PASS (${requests} HTTP requests, full lifecycle, restart and unchanged persisted data)`);
  } finally {
    await stop(server?.child);
    await fs.rm(data, { recursive: true, force: true });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
