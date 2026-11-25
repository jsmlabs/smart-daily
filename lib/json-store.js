const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");

function createSerialQueue() {
  let tail = Promise.resolve();
  return function run(operation) {
    const result = tail.then(operation);
    tail = result.catch(() => {});
    return result;
  };
}

function createJsonStore(directory) {
  const run = createSerialQueue();
  const backupDirectory = path.join(directory, "backups");

  function paths(name) {
    return {
      primary: path.join(directory, name),
      backup: path.join(backupDirectory, name)
    };
  }

  function parseArray(raw, name) {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) {
      throw new Error(`Invalid ${name}: Root value must be an array.`);
    }
    return value;
  }

  async function readRaw(name) {
    const { primary, backup } = paths(name);
    try {
      return await fs.readFile(primary, "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      try {
        await fs.stat(backup);
      } catch (backupError) {
        if (backupError.code === "ENOENT") return null;
        throw backupError;
      }
      throw new Error(`Missing ${name}; backup exists. Restore explicitly before continuing.`);
    }
  }

  async function read(name) {
    const raw = await readRaw(name);
    return raw === null ? [] : parseArray(raw, name);
  }

  async function atomicReplace(destination, contents) {
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const temporary = `${destination}.${randomUUID()}.tmp`;
    const handle = await fs.open(temporary, "wx", 0o600);
    try {
      try {
        await handle.writeFile(contents, "utf8");
        await handle.sync();
      } finally {
        await handle.close();
      }
      await fs.rename(temporary, destination);
    } finally {
      await fs.unlink(temporary).catch(() => {});
    }
  }

  // Call within run() for the entire read/validate/mutate/write operation.
  async function write(name, value) {
    if (!Array.isArray(value)) throw new TypeError("Stored value must be an array.");
    const serialized = `${JSON.stringify(value, null, 2)}\n`;
    const previous = await readRaw(name);
    const { primary, backup } = paths(name);
    if (previous !== null) {
      parseArray(previous, name);
      await atomicReplace(backup, previous);
    }
    await atomicReplace(primary, serialized);
  }

  function initialize(name) {
    return run(async () => {
      const previous = await readRaw(name);
      if (previous === null) {
        await atomicReplace(paths(name).primary, "[]\n");
      } else {
        parseArray(previous, name);
      }
    });
  }

  return { run, read, write, initialize };
}

module.exports = { createJsonStore, createSerialQueue };
