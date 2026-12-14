import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { planReuse, readRun, recordRun } from "../src/work-ledger.mjs";

async function tempRoot(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "flowkit-ledger-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return root;
}

const project = "手册";
const key = "summary";
const inputs = { policy: "v1", locale: "en" };
const steps = [
  { action: "Draft", outcome: "Rejected", reason: "Stale policy" },
  { action: "Revise", outcome: "Accepted", reason: "Uses the current policy" }
];
const asset = { key, inputs, content: "Approved summary", verified: true, step: 1 };
const run = { project, runId: "z", goal: "Update the handbook", steps, assets: [asset] };
const request = { project, needs: [{ key, inputs }] };

test("persists the full process, preserves request order and scopes run IDs to a project", async t => {
  const root = await tempRoot(t);
  assert.deepEqual(await recordRun(root, run), run);
  const [dir] = await fs.readdir(root);
  const saved = path.join(root, dir, "00000001.json");
  assert.deepEqual(JSON.parse(await fs.readFile(saved, "utf8")), run);
  const other = { ...request, project: "other" };
  assert.equal((await planReuse(root, other))[0].status, "missing");
  await recordRun(root, { ...run, project: other.project, assets: [] });
  await assert.rejects(recordRun(root, { ...run, assets: [] }), /Duplicate runId/);
  assert.deepEqual(await planReuse(root, { project, needs: [
    { key: "other", inputs }, { key, inputs: { locale: "en", policy: "v1" } }
  ] }), [
    { key: "other", status: "missing", sourceRun: null, content: null, step: null, changed: [] },
    { key, status: "reuse", sourceRun: "z", content: asset.content, step: steps[1], changed: [] }
  ]);
});

test("checks added, removed and modified inputs against the latest run containing the key", async t => {
  const root = await tempRoot(t);
  await recordRun(root, run);
  const updated = { ...asset, inputs: { policy: "v2", region: "north" }, content: "Revised" };
  await recordRun(root, { ...run, runId: "a", assets: [updated] });
  await recordRun(root, { ...run, runId: "b", assets: [] });
  assert.deepEqual(await planReuse(root, request), [{
    key, status: "refresh", sourceRun: "a", content: null, step: steps[1],
    changed: ["locale", "policy", "region"]
  }]);
  const [match] = await planReuse(root, { project, needs: [{ key, inputs: updated.inputs }] });
  assert.equal(match.content, "Revised");
});

test("an unverified revision withholds content even when an older verified copy matches", async t => {
  const root = await tempRoot(t);
  await recordRun(root, run);
  await recordRun(root, { ...run, runId: "a", assets: [{ ...asset, verified: false, step: 0 }] });
  assert.deepEqual(await planReuse(root, request), [{
    key, status: "unverified", sourceRun: "a", content: null, step: steps[0], changed: []
  }]);
  const [changed] = await planReuse(root, { project, needs: [{ key, inputs: { policy: "v1" } }] });
  assert.equal(changed.status, "unverified");
  assert.deepEqual(changed.changed, ["locale"]);
});

test("rejects invalid runs and requests before writing", async t => {
  const root = await tempRoot(t);
  for (const patch of [
    { project: "../outside" }, { runId: ".." }, { goal: " " }, { steps: [] },
    { steps: [{ ...steps[0], reason: "" }, steps[1]] }, { assets: [asset, asset] },
    ...[{ inputs: {} }, { inputs: "bad" }, { inputs: ["v1"] }, { inputs: { policy: 1 } },
      { reusedFrom: "" }, { reusedFrom: null }, { verified: "true" }, { content: "" },
      { key: " " }, { step: 2 }, { step: -1 }, { step: 0.5 }].map(change => ({ assets: [{ ...asset, ...change }] }))
  ]) {
    await assert.rejects(recordRun(root, { ...run, ...patch }), TypeError);
  }
  await assert.rejects(planReuse(root, { project, needs: [{ key, inputs: { policy: "" } }] }), TypeError);
  await assert.rejects(planReuse(root, { project, needs: [{ key, inputs: "v1" }] }), TypeError);
  await assert.rejects(readRun(root, { project, runId: "" }), TypeError);
  assert.deepEqual(await fs.readdir(root), []);
});

test("ignores unfinished writes and fails on corrupt records instead of reusing older content", async t => {
  const root = await tempRoot(t);
  await recordRun(root, run);
  const [dir] = await fs.readdir(root);
  await fs.writeFile(path.join(root, dir, "partial.tmp"), "{");
  assert.equal((await planReuse(root, request))[0].status, "reuse");
  await fs.writeFile(path.join(root, dir, "00000002.json"), "{");
  await assert.rejects(planReuse(root, request), SyntaxError);
  await assert.rejects(recordRun(root, { ...run, runId: "new" }), SyntaxError);
});

test("reads full runs and preserves valid reuse links after further revisions", async t => {
  const root = await tempRoot(t);
  await recordRun(root, run);
  await recordRun(root, { ...run, runId: "other", assets: [] });
  const copy = { ...run, runId: "copy", assets: [
    { ...asset, inputs: { locale: "en", policy: "v1" }, reusedFrom: run.runId }
  ] };
  assert.deepEqual(await recordRun(root, copy), copy);
  await recordRun(root, { ...run, runId: "later", assets: [{ ...asset, content: "Updated" }] });
  assert.deepEqual(await readRun(root, { project, runId: "copy" }), copy);
  assert.deepEqual(await readRun(root, { project, runId: run.runId }), run);
  assert.equal(await readRun(root, { project: "other", runId: run.runId }), null);
  assert.equal(await readRun(root, { project, runId: "unknown" }), null);
});

test("requires the latest verified version of the same key, inputs and exact content", async t => {
  const root = await tempRoot(t);
  await recordRun(root, run);
  const attempt = patch => recordRun(root, {
    ...run, runId: "copy", assets: [{ ...asset, reusedFrom: run.runId, ...patch }]
  });
  for (const change of [
    { reusedFrom: "unknown" }, { key: "other" }, { inputs: { ...inputs, policy: "v2" } },
    { inputs: { policy: "v1" } }, { content: asset.content + "\n" }
  ]) await assert.rejects(attempt(change), /Invalid reusedFrom/);
  await recordRun(root, { ...run, runId: "new" });
  await assert.rejects(attempt({}), /Invalid reusedFrom/);
  await recordRun(root, { ...run, runId: "draft", assets: [{ ...asset, verified: false }] });
  await assert.rejects(attempt({ reusedFrom: "draft" }), /Invalid reusedFrom/);
  assert.equal(await readRun(root, { project, runId: "copy" }), null);
});

test("revalidates persisted reuse links before returning any results", async t => {
  const root = await tempRoot(t);
  await recordRun(root, run);
  const copy = await recordRun(root, { ...run, runId: "copy", assets: [{ ...asset, reusedFrom: run.runId }] });
  const [dir] = await fs.readdir(root);
  copy.assets[0].content = "Mismatched body";
  await fs.writeFile(path.join(root, dir, "00000002.json"), JSON.stringify(copy));
  await assert.rejects(readRun(root, { project, runId: "copy" }), /Invalid reusedFrom/);
  await assert.rejects(planReuse(root, request), /Invalid reusedFrom/);
});
