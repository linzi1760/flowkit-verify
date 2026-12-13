import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { TaskFormatError } from "../src/verify.mjs";
import { verifyPlan } from "../src/verify-plan.mjs";

const workspace = fileURLToPath(new URL("../examples/workspace/", import.meta.url));

function node(taskId, dependsOn = [], type = "json-valid") {
  return {
    task: {
      schemaVersion: "flowkit.verify/v1", taskId, allowedPaths: ["reports/"],
      criteria: [{ id: "check", type, path: "reports/summary.json" }]
    },
    dependsOn
  };
}

test("checks a diamond in stable dependency order with fresh local reports", async () => {
  const inputs = [node("release", ["a", "b"]), node("b", ["root"]), node("root"), node("a", ["root"])];
  const { status, nodes } = await verifyPlan(inputs, { workspace, locale: "zh-CN" });
  assert.equal(status, "PASS");
  assert.deepEqual(nodes.map(n => n.taskId), ["root", "b", "a", "release"]);
  for (const result of nodes) {
    assert.equal(result.report.taskId, result.taskId);
    assert.equal(result.report.locale, "zh-CN");
    assert.equal(result.report.criteria[0].code, "JSON_VALID");
    assert.deepEqual(result.blockedBy, []);
  }
});

test("FAIL takes precedence, propagates only through dependencies and ignores supplied reports", async () => {
  const missing = node("missing");
  missing.task.criteria[0].path = "reports/absent.json";
  missing.report = { status: "PASS" };
  const { status, nodes } = await verifyPlan([
    missing, node("unknown", [], "browser-check"), node("independent"),
    node("combine", ["unknown", "independent", "missing"]), node("ship", ["combine"])
  ], { workspace });
  assert.equal(status, "FAIL");
  assert.equal(nodes[0].report.criteria[0].code, "FILE_NOT_FOUND");
  assert.deepEqual(nodes.map(n => n.status), ["FAIL", "INCOMPLETE", "PASS", "BLOCKED", "BLOCKED"]);
  assert.deepEqual(nodes[3].blockedBy, ["unknown", "missing"]);
  assert.deepEqual(nodes[4].blockedBy, ["combine"]);
  assert.equal(nodes[3].report, null);
  assert.equal(nodes[4].report, null);
});

test("insufficient evidence blocks dependants without claiming a failure", async () => {
  const check = node("review", [], "unsupported");
  const plan = await verifyPlan([check, node("ship", ["review"])], { workspace });
  assert.equal(plan.status, "INCOMPLETE");
  assert.equal(plan.nodes[0].report.criteria[0].code, "UNSUPPORTED_CHECK");
  assert.equal(plan.nodes[1].status, "BLOCKED");
});

test("rejects malformed graphs and invalid downstream tasks before workspace access", async () => {
  const invalid = node("invalid", ["root"]);
  invalid.task.criteria = [];
  for (const input of [
    null, [], [null], [node("a"), node("a")], [node("a", ["b"])],
    [node("a", "b")], [node("a", [42])], [node("a"), node("b", ["a", "a"])],
    [node("a", ["a"])], [node("root"), node("b", ["c"]), node("c", ["b"])],
    [node("root"), invalid]
  ]) {
    await assert.rejects(verifyPlan(input, { workspace: workspace + "absent" }),
      error => error instanceof TaskFormatError && error.code === "INVALID_TASK");
  }
});
