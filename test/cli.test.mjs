import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const cli = path.resolve(here, "../src/cli.mjs");

test("top-level help supports Simplified Chinese", () => {
  const result = spawnSync(process.execPath, [cli, "--help", "--locale", "zh-CN"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /用法/);
});

test("top-level version is available", () => {
  const result = spawnSync(process.execPath, [cli, "--version"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.equal(result.stdout.trim(), "0.1.0");
});

test("rejects unsupported locale values", () => {
  const result = spawnSync(process.execPath, [cli, "--help", "--locale", "fr"], { encoding: "utf8" });
  assert.equal(result.status, 64);
  assert.match(result.stderr, /locale/);
});

test("runs when invoked through a symlinked package bin", async (t) => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "flowkit-verify-bin-"));
  t.after(async () => fs.rm(temp, { recursive: true, force: true }));
  const link = path.join(temp, "flowkit-verify");
  try {
    await fs.symlink(cli, link);
  } catch (error) {
    if (["EPERM", "EACCES", "ENOTSUP", "EINVAL"].includes(error.code)) {
      t.skip("Symlink creation is not permitted in this environment.");
      return;
    }
    throw error;
  }
  const result = spawnSync(process.execPath, [link, "--version"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.equal(result.stdout.trim(), "0.1.0");
});
