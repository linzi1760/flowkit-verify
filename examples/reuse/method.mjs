import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { planReuse, recordRun } from "../../src/work-ledger.mjs";

const { values: { zh } } = parseArgs({ options: { zh: { type: "boolean" } } });
const project = "demo-ui";
const check = { key: "late-read", inputs: { policy: "latest-only" } };

// Simulate a delayed response without clocks or a network. Only these actions exist.
function replay(actions, previous, current, guarded) {
  let shown = previous, revision = 0, pending;
  return actions.map(action => {
    let reason;
    switch (action) {
      case "hold-read":
        pending = { value: shown, revision };
        reason = "The first request is still in flight.";
        break;
      case "show-new":
        shown = current;
        revision++;
        reason = "A newer state is now authoritative.";
        break;
      case "release-read":
        if (!guarded || pending.revision === revision) shown = pending.value;
        reason = guarded ? "Only the current revision may update the view." : "Every response overwrites the view.";
        break;
      default:
        throw new Error("Unknown action.");
    }
    return { action, outcome: shown, reason };
  });
}

function compare(label, actions, previous, current) {
  const before = replay(actions, previous, current, false);
  const after = replay(actions, previous, current, true);
  const bug = before.at(-1).outcome, fix = after.at(-1).outcome;
  assert.equal(bug, previous);
  assert.equal(fix, current);
  console.log(label, " ·  FAIL (" + bug + ") → PASS (" + fix + ")");
  return { before, after };
}

// The host selects the reviewed sequence, keeping the original values in history.
async function save(root, runId, goal, trial, sourceRun) {
  const steps = [...trial.before, ...trial.after];
  const content = JSON.stringify(trial.after.map(step => step.action));
  const asset = { ...check, content, verified: true, step: steps.length - 1 };
  if (sourceRun) asset.reusedFrom = sourceRun;
  await recordRun(root, { project, runId, goal, steps, assets: [asset] });
}

const root = await mkdtemp(join(tmpdir(), "flowkit-method-"));
try {
  const first = compare(zh ? "切换工作台" : "Switch workspace",
    ["hold-read", "show-new", "release-read"], "A", "B");
  await save(root, "workspace", "Keep the selected workspace's task list visible", first);

  // The same check now runs with a different task and different data.
  const [saved] = await planReuse(root, { project, needs: [check] });
  assert.equal(saved.status, "reuse");
  const actions = JSON.parse(saved.content);
  console.log(saved.status, " · ", actions.join(" → "));
  const next = compare(zh ? "保存新版文档" : "Save document", actions, "v1", "v2");
  await save(root, "document", "Keep the newly saved version visible", next, saved.sourceRun);

  const [stream] = await planReuse(root, {
    project, needs: [{ key: check.key, inputs: { policy: "merge-messages" } }]
  });
  assert.equal(stream.status, "refresh");
  assert.equal(stream.content, null);
  console.log(stream.status, zh ? " ·  消息流需要合并，跳过这项检查。" : " ·  A message stream needs merging. Skip this check.");
} finally {
  await rm(root, { recursive: true, force: true });
}
