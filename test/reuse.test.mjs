import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readRun } from "../src/work-ledger.mjs";
import { first, second, startWeek, nextWeek } from "../examples/reuse/weekly.mjs";

const demo = fileURLToPath(new URL("../examples/reuse/demo.mjs", import.meta.url));
async function store(t) {
  const dir = await mkdtemp(join(tmpdir(), "flowkit-weekly-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test("one process records the correction and another uses it without changing history", async t => {
  const root = await store(t);
  const run = week => JSON.parse(execFileSync(process.execPath,
    [demo, "--json", "--store", root, "--week", week], { encoding: "utf8" }));
  const a = run("1").first;
  assert.equal(a.messages.length, 5);
  assert.equal(a.brief, "Week 1 | 3 tickets");
  assert.match(a.saved.steps[0].reason, /Rejected/);
  const b = run("2").second;
  assert.equal(b.messages.length, 6);
  assert.equal(b.brief, "Week 2 | 4 tickets");
  assert.deepEqual(b.plan.map(item => item.status), ["reuse", "reuse", "refresh"]);
  assert.equal(b.plan[2].content, null);
  assert.deepEqual(b.plan[2].changed, ["data"]);
  assert.deepEqual([b.baseline, b.total, b.delta], [3, 4, 1]);
  assert.deepEqual(b.saved.assets.map(item => item.reusedFrom), ["week-1", "week-1", undefined]);
  assert.equal(b.saved.steps[1].reason, a.saved.steps[1].reason);
  assert.deepEqual(await readRun(root, { project: "support", runId: "week-1" }), a.saved);
  assert.deepEqual(await readRun(root, { project: "support", runId: "week-2" }), b.saved);
});

test("changing the counting policy requires a fresh decision before saving the next report", async t => {
  const root = await store(t);
  await startWeek(root);
  await assert.rejects(nextWeek(root, second, "support-v2"), /Review/);
  assert.equal(await readRun(root, { project: "support", runId: "week-2" }), null);
});

test("an identical export can reuse the number, a different export produces a fresh count", async t => {
  for (const [messages, status, count] of [[first, "reuse", 3], [["X", "X"], "refresh", 1]]) {
    const root = await store(t);
    await startWeek(root);
    const report = await nextWeek(root, messages);
    assert.equal(report.plan[2].status, status);
    assert.equal(report.total, count);
    assert.equal(report.delta, count - 3);
  }
});
