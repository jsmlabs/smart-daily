const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { createJsonStore, createSerialQueue } = require("../lib/json-store");

async function main() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "smart-daily-store-"));
  try {
    const queue = createSerialQueue();
    const order = [];
    const first = queue(async () => { order.push(1); throw new Error("test failure"); });
    const second = queue(async () => { order.push(2); return "ok"; });
    await assert.rejects(first, /test failure/);
    assert.equal(await second, "ok");
    assert.deepEqual(order, [1, 2]);

    const store = createJsonStore(root);
    const file = path.join(root, "goals.json");
    const backup = path.join(root, "backups", "goals.json");
    await Promise.all(Array.from({ length: 10 }, () => store.initialize("goals.json")));
    assert.deepEqual(await store.read("goals.json"), []);
    await Promise.all(Array.from({ length: 20 }, (_, i) => store.run(async () => {
      const records = await store.read("goals.json");
      records.push({ id: i });
      await store.write("goals.json", records);
    })));
    const records = await store.read("goals.json");
    assert.equal(records.length, 20);
    assert.equal(new Set(records.map(record => record.id)).size, 20);
    assert.deepEqual(JSON.parse(await fs.readFile(backup, "utf8")), records.slice(0, -1));

    const original = await fs.readFile(file, "utf8");
    // Simulate a failed backup replacement without relying on OS permissions.
    await fs.rm(backup);
    await fs.mkdir(backup);
    await assert.rejects(store.run(() => store.write("goals.json", [])));
    assert.equal(await fs.readFile(file, "utf8"), original);
    assert.equal((await fs.readdir(path.dirname(backup))).some(name => name.endsWith(".tmp")), false);
    await fs.rmdir(backup);
    await store.run(() => store.write("goals.json", [...records, { id: 20 }]));
    assert.equal((await store.read("goals.json")).length, 21);
    assert.equal(await fs.readFile(backup, "utf8"), original);

    // Corrupt or missing primary with a backup must not silently become empty.
    await fs.writeFile(file, "invalid JSON");
    await assert.rejects(store.read("goals.json"));
    await assert.rejects(store.run(() => store.write("goals.json", [])));
    assert.equal(await fs.readFile(file, "utf8"), "invalid JSON");
    assert.equal(await fs.readFile(backup, "utf8"), original);
    await fs.unlink(file);
    await assert.rejects(store.read("goals.json"), /backup exists/);
    await assert.rejects(store.initialize("goals.json"), /backup exists/);
    await assert.rejects(store.run(() => store.write("goals.json", [])), /backup exists/);
    await fs.copyFile(backup, file);
    assert.deepEqual(await store.read("goals.json"), records);

    assert.deepEqual(await store.read("pilot-reviews.json"), []);
    await store.run(() => store.write("pilot-reviews.json", [{ id: "first" }]));
    assert.deepEqual(await store.read("pilot-reviews.json"), [{ id: "first" }]);
    assert.equal((await fs.readdir(root)).some(name => name.endsWith(".tmp")), false);
    console.log("JSON persistence tests: PASS (queue, 20 writes, backups, failures, recovery)");
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
