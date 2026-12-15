import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const demo = fileURLToPath(new URL("../examples/reuse/method.mjs", import.meta.url));

test("a delayed read check transfers to a saved document and stops at a merge policy", async t => {
  const dir = await mkdtemp(join(tmpdir(), "flowkit-method-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const zh of [false, true]) {
    const output = execFileSync(process.execPath, zh ? [demo, "--zh"] : [demo], {
      encoding: "utf8", env: { ...process.env, TMPDIR: dir, TMP: dir, TEMP: dir }
    });
    const [first, reuse, next, skip] = output.trim().split(/\r?\n/);
    assert.match(first, /FAIL \(A\) → PASS \(B\)/);
    assert.match(reuse, /^reuse.*hold-read → show-new → release-read/);
    assert.match(next, /FAIL \(v1\) → PASS \(v2\)/);
    assert.match(skip, zh ? /^refresh.*消息流/ : /^refresh.*message stream/);
    assert.deepEqual(await readdir(dir), []);
  }
});
