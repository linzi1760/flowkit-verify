import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verifyTask } from "../src/verify.mjs";

const script = fileURLToPath(new URL("../examples/delivery/demo.mjs", import.meta.url));

test("the quick comparison changes one rule while holding the candidate fixed", () => {
  const result = JSON.parse(execFileSync(process.execPath, [script, "--compare", "--json"], { encoding: "utf8" }));
  const { basic, pinned } = result;
  assert.deepEqual(basic.nodes.map(n => n.status), ["PASS", "PASS", "PASS"]);
  assert.deepEqual(pinned.nodes.map(n => n.status), ["FAIL", "PASS", "BLOCKED"]);
  assert.deepEqual(pinned.nodes[2].blockedBy, ["approval"]);
  assert.deepEqual(basic.nodes[0].report.criteria, pinned.nodes[0].report.criteria.slice(0, 2));
  assert.equal(pinned.nodes[0].report.criteria[2].code, "HASH_MISMATCH");
  for (const args of [[], ["--zh"]]) {
    const summary = execFileSync(process.execPath, [script, "--compare", ...args], { encoding: "utf8" });
    assert.match(summary, /PASS\s+PASS\s+PASS\s+PASS/);
    assert.match(summary, /FAIL\s+PASS\s+BLOCKED\s+FAIL/);
    assert.match(summary, /HASH_MISMATCH/);
  }
});

test("existence and valid JSON alone miss the same-size substitution", async t => {
  const workspace = await mkdtemp(join(tmpdir(), "flowkit-control-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  const [{ task }] = JSON.parse(await readFile(new URL("../examples/delivery/plan.json", import.meta.url), "utf8"));
  const candidate = '{"approved":null}\n';
  await writeFile(join(workspace, "approval.json"), candidate);
  const loose = structuredClone(task);
  loose.criteria[1] = { id: "exists", type: "file-exists", path: "approval.json" };
  assert.equal((await verifyTask(loose, { workspace })).status, "PASS");
  const strict = await verifyTask(task, { workspace });
  assert.equal(strict.status, "FAIL");
  assert.equal(strict.criteria[1].code, "HASH_MISMATCH");
});

test("the offline replay matches real reports for drift, recovery and missing evidence", async () => {
  const runs = JSON.parse(execFileSync(process.execPath, [script, "--json"], { encoding: "utf8" }));
  const html = await readFile(new URL("../docs/demo/delivery.html", import.meta.url), "utf8");
  const replay = JSON.parse(html.match(/<script type="application\/json" id="runs">([\s\S]+?)<\/script>/)[1]);
  assert.deepEqual(Object.keys(replay), ["reviewed", "changed", "restored", "unsupported"]);
  assert.deepEqual(Object.keys(runs), Object.keys(replay));

  for (const [name, { nodes, status }] of Object.entries(runs)) {
    assert.deepEqual(nodes.map(node => node.taskId), ["approval", "page", "handoff"]);
    const [syntax, hash] = nodes[0].report.criteria;
    assert.equal(syntax.code, "JSON_VALID");
    assert.equal(hash.actualBytes, 18);
    assert.equal(hash.expectedSha256, runs.reviewed.nodes[0].report.criteria[1].actualSha256);
    assert.deepEqual(replay[name], [...nodes.map(node => node.status), status, hash.actualSha256.slice(0, 12)]);
  }
  assert.equal(runs.changed.nodes[0].report.criteria[1].code, "HASH_MISMATCH");
  assert.deepEqual(runs.changed.nodes[2].blockedBy, ["approval"]);
  assert.equal(runs.restored.status, "PASS");
  assert.equal(runs.unsupported.nodes[1].report.criteria[1].code, "UNSUPPORTED_CHECK");
  assert.deepEqual(runs.unsupported.nodes[2].blockedBy, ["page"]);
});
