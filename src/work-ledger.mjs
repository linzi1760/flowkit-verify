import { createHash, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

function text(value, field) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(field + " must be nonempty text.");
  return value;
}

function identifier(value, field) {
  if (/[/\\\0]/.test(text(value, field)) || [".", ".."].includes(value.trim())) {
    throw new TypeError("Invalid " + field);
  }
  return value;
}

function need({ key, inputs }) {
  if (!inputs || typeof inputs !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(inputs))
      || !Object.keys(inputs).length) {
    throw new TypeError("inputs must be a nonempty object.");
  }
  for (const [name, value] of Object.entries(inputs)) {
    text(name, "input name");
    text(value, "input value");
  }
  return { key: text(key, "key"), inputs: { ...inputs } };
}

// Snapshot only the declared fields before the first await.
function snapshot({ project, runId, goal, steps, assets }) {
  identifier(project, "project");
  identifier(runId, "runId");
  text(goal, "goal");
  if (!Array.isArray(steps) || !steps.length) throw new TypeError("steps must be a nonempty array.");
  if (!Array.isArray(assets)) throw new TypeError("assets must be an array.");
  const history = Array.from(steps, ({ action, outcome, reason }) => ({
    action: text(action, "action"), outcome: text(outcome, "outcome"), reason: text(reason, "reason")
  }));
  const keys = new Set();
  const items = Array.from(assets, asset => {
    const { key, inputs } = need(asset);
    const { content, verified, step } = asset;
    if (keys.has(key)) throw new TypeError("Duplicate asset key: " + key);
    keys.add(key);
    if (typeof verified !== "boolean") throw new TypeError("verified must be a boolean.");
    if (!Number.isInteger(step) || step < 0 || step >= steps.length) throw new TypeError("Invalid source step.");
    const item = { key, content: text(content, "content"), inputs, verified, step };
    if (Object.hasOwn(asset, "reusedFrom")) item.reusedFrom = identifier(asset.reusedFrom, "reusedFrom");
    return item;
  });
  return { project, runId, goal, steps: history, assets: items };
}

function filename(sequence) {
  return String(sequence).padStart(8, "0") + ".json";
}

function changedInputs(before, after) {
  const names = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...names].filter(name => !Object.hasOwn(before, name) || !Object.hasOwn(after, name)
    || before[name] !== after[name]).sort();
}

// Resolve references against the history as it stood immediately before this run.
function checkSources(run, latest) {
  for (const item of run.assets) {
    if (!item.reusedFrom) continue;
    const prior = latest.get(item.key);
    if (!prior || prior.sourceRun !== item.reusedFrom || !prior.asset.verified
        || prior.asset.content !== item.content || changedInputs(prior.asset.inputs, item.inputs).length) {
      throw new Error("Invalid reusedFrom for " + item.key + " in " + run.runId);
    }
  }
}

// A trusted, single-writer directory. Only committed sequence files count.
async function readLedger(root, project, lookupId) {
  const digest = createHash("sha256").update(project).digest("hex");
  const dir = path.join(text(root, "root"), "project-" + digest);
  const ids = new Set();
  const latest = new Map();
  let match = null;
  let files;
  try {
    files = await fs.readdir(dir);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    files = [];
  }
  const records = files.filter(file => file.endsWith(".json"));
  records.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  for (const file of records) {
    if (file !== filename(ids.size + 1)) throw new Error("Invalid ledger sequence: " + file);
    const run = snapshot(JSON.parse(await fs.readFile(path.join(dir, file), "utf8")));
    if (run.project !== project || ids.has(run.runId)) throw new Error("Invalid ledger record: " + file);
    checkSources(run, latest);
    if (run.runId === lookupId) match = run;
    ids.add(run.runId);
    for (const asset of run.assets) {
      latest.set(asset.key, { asset, sourceRun: run.runId, step: run.steps[asset.step] });
    }
  }
  return { dir, ids, latest, match };
}

export async function readRun(root, { project, runId }) {
  identifier(project, "project");
  identifier(runId, "runId");
  const { match } = await readLedger(root, project, runId);
  return match;
}

export async function recordRun(root, run) {
  const record = snapshot(run);
  const { dir, ids, latest } = await readLedger(root, record.project);
  if (ids.has(record.runId)) throw new Error("Duplicate runId: " + record.runId);
  checkSources(record, latest);
  await fs.mkdir(dir, { recursive: true });
  const pending = path.join(dir, randomUUID() + ".tmp");
  try {
    await fs.writeFile(pending, JSON.stringify(record, null, 2) + "\n", { flag: "wx" });
    // Publish the complete file in one operation, without replacing a prior record.
    await fs.link(pending, path.join(dir, filename(ids.size + 1)));
  } finally {
    await fs.rm(pending, { force: true });
  }
  return record;
}

export async function planReuse(root, { project, needs }) {
  identifier(project, "project");
  if (!Array.isArray(needs)) throw new TypeError("needs must be an array.");
  const requests = Array.from(needs, need);
  const { latest } = await readLedger(root, project);
  return requests.map(({ key, inputs }) => {
    const found = latest.get(key);
    if (!found) return { key, status: "missing", sourceRun: null, content: null, step: null, changed: [] };
    const { asset, sourceRun, step } = found;
    const changed = changedInputs(asset.inputs, inputs);
    const status = !asset.verified ? "unverified" : changed.length ? "refresh" : "reuse";
    return { key, status, sourceRun, content: status === "reuse" ? asset.content : null, step, changed };
  });
}
