import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { verifyTask } from "../src/verify.mjs";

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "flowkit-verify-"));
  t.after(async () => fs.rm(root, { recursive: true, force: true }));
  await fs.mkdir(path.join(root, "dist"), { recursive: true });
  await fs.mkdir(path.join(root, "reports"), { recursive: true });
  await fs.writeFile(path.join(root, "dist", "index.html"), "<h1>Hello FlowKit</h1>\n");
  await fs.writeFile(path.join(root, "reports", "summary.json"), '{"ok":true}\n');
  return root;
}

function task(criteria) {
  return {
    schemaVersion: "flowkit.verify/v1",
    taskId: "test-task",
    title: { en: "Test task", "zh-CN": "测试任务" },
    goal: { en: "Test goal", "zh-CN": "测试目标" },
    allowedPaths: ["dist/", "reports/"],
    criteria
  };
}

test("passes when required local checks all pass", async (t) => {
  const root = await fixture(t);
  const report = await verifyTask(task([
    { id: "exists", type: "file-exists", path: "dist/index.html" },
    { id: "contains", type: "text-contains", path: "dist/index.html", expectedText: "Hello FlowKit" },
    { id: "json", type: "json-valid", path: "reports/summary.json" }
  ]), { workspace: root });
  assert.equal(report.status, "PASS");
  assert.equal(report.counts.pass, 3);
});

test("fails when exact text is absent", async (t) => {
  const root = await fixture(t);
  const report = await verifyTask(task([
    { id: "contains", type: "text-contains", path: "dist/index.html", expectedText: "not present" }
  ]), { workspace: root });
  assert.equal(report.status, "FAIL");
  assert.equal(report.criteria[0].code, "TEXT_NOT_FOUND");
});

test("fails closed for path traversal", async (t) => {
  const root = await fixture(t);
  const report = await verifyTask(task([
    { id: "escape", type: "file-exists", path: "../outside.txt" }
  ]), { workspace: root });
  assert.equal(report.status, "FAIL");
  assert.equal(report.criteria[0].code, "INVALID_PATH");
});

test("fails when a path is outside allowedPaths", async (t) => {
  const root = await fixture(t);
  const report = await verifyTask(task([
    { id: "outside", type: "file-exists", path: "README.md" }
  ]), { workspace: root });
  assert.equal(report.status, "FAIL");
  assert.equal(report.criteria[0].code, "PATH_OUT_OF_SCOPE");
});

test("fails when a required file is missing", async (t) => {
  const root = await fixture(t);
  const report = await verifyTask(task([
    { id: "missing", type: "file-exists", path: "dist/missing.html" }
  ]), { workspace: root });
  assert.equal(report.status, "FAIL");
  assert.equal(report.criteria[0].code, "FILE_NOT_FOUND");
});

test("reports unsupported checks as INCOMPLETE, never PASS", async (t) => {
  const root = await fixture(t);
  const report = await verifyTask(task([
    { id: "browser", type: "browser-behavior", path: "dist/index.html" }
  ]), { workspace: root });
  assert.equal(report.status, "INCOMPLETE");
  assert.equal(report.criteria[0].code, "UNSUPPORTED_CHECK");
});

test("checks SHA-256 against actual file bytes", async (t) => {
  const root = await fixture(t);
  const bytes = await fs.readFile(path.join(root, "dist", "index.html"));
  const digest = crypto.createHash("sha256").update(bytes).digest("hex");
  const report = await verifyTask(task([
    { id: "hash", type: "sha256", path: "dist/index.html", expectedSha256: digest }
  ]), { workspace: root });
  assert.equal(report.status, "PASS");
  assert.equal(report.criteria[0].actualSha256, digest);
});

test("rejects symbolic links", async (t) => {
  const root = await fixture(t);
  const target = path.join(root, "dist", "linked.html");
  try {
    await fs.symlink(path.join(root, "dist", "index.html"), target);
  } catch (error) {
    if (["EPERM", "EACCES", "ENOTSUP", "EINVAL"].includes(error.code)) {
      t.skip("Symlink creation is not permitted in this environment.");
      return;
    }
    throw error;
  }
  const report = await verifyTask(task([
    { id: "symlink", type: "file-exists", path: "dist/linked.html" }
  ]), { workspace: root });
  assert.equal(report.status, "FAIL");
  assert.equal(report.criteria[0].code, "SYMLINK_NOT_ALLOWED");
});

test("uses the requested Chinese locale", async (t) => {
  const root = await fixture(t);
  const report = await verifyTask(task([
    { id: "missing", type: "file-exists", path: "dist/missing.html" }
  ]), { workspace: root, locale: "zh-CN" });
  assert.equal(report.locale, "zh-CN");
  assert.equal(report.criteria[0].message, "文件不存在。");
});

test("an optional failed check does not block required checks", async (t) => {
  const root = await fixture(t);
  const report = await verifyTask(task([
    { id: "required", type: "file-exists", path: "dist/index.html", required: true },
    { id: "optional", type: "file-exists", path: "dist/optional.html", required: false }
  ]), { workspace: root });
  assert.equal(report.status, "PASS");
  assert.equal(report.counts.fail, 1);
});
