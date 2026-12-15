import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { openProjectFiles } from "../examples/project-files/project-files.mjs";

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "project-files-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const a = join(root, "A"), b = join(root, "B");
  for (const folder of [join(a, "tasks", "分析"), join(a, "review"), b]) {
    await mkdir(folder, { recursive: true });
  }
  const projects = new Map([["A", a], ["B", b]]);
  const open = current => openProjectFiles({ projects, project: "A", current });
  return { a, b, projects, open };
}

test("all tasks in one project share one folder, without sharing personal drafts", async t => {
  const { a, open } = await fixture(t);
  const [first, second] = await Promise.all([open("tasks/分析"), open("review")]);
  assert.equal(first.shared, join(a, "shared"));
  assert.equal(second.shared, first.shared);
  await writeFile(join(a, "tasks", "分析", "draft.md"), "personal");
  assert.equal(await second.find("draft.md"), null);
  assert.deepEqual(await readdir(first.shared), []);
  await writeFile(join(first.shared, "guide.md"), "approved");
  assert.deepEqual(await second.find("guide.md"), { project: "A", source: "shared", relativePath: "shared/guide.md" });
  await open("review");
  assert.equal(await readFile(join(first.shared, "guide.md"), "utf8"), "approved");
});

test("an exact local file wins even when a shared version is newer, unless explicitly selected", async t => {
  const { a, open } = await fixture(t);
  const task = await open("tasks\\分析");
  await writeFile(join(a, "tasks", "分析", "规范.md"), "local");
  await writeFile(join(task.shared, "规范.md"), "shared");
  const local = { project: "A", source: "current", relativePath: "tasks/分析/规范.md" };
  assert.deepEqual(await task.find("规范.md"), local);
  assert.deepEqual(await task.find("规范.md", { sharedFrom: "A" }),
    { project: "A", source: "shared", relativePath: "shared/规范.md" });
  assert.deepEqual(await task.find("规范.md"), local);
  await writeFile(join(a, "guide.md"), "root");
  assert.equal((await (await open(".")).find("guide.md")).source, "current");
  assert.equal(await task.find("guide.md"), null);
});

test("a miss does not even consult another registered project, and explicit selection never falls back", async t => {
  const { a, b, projects, open } = await fixture(t);
  const task = await open("review");
  await writeFile(join(a, "review", "local.txt"), "private");
  await writeFile(join(b, "local.txt"), "private");
  const seen = [];
  const get = projects.get.bind(projects);
  projects.get = key => { seen.push(key); return get(key); };
  assert.equal(await task.find("external.txt"), null);
  assert.ok(!seen.includes("B"));
  assert.equal(await task.find("local.txt", { sharedFrom: "B" }), null);
  assert.deepEqual(await readdir(b), ["local.txt"]);
  await mkdir(join(b, "shared"));
  await writeFile(join(b, "shared", "external.txt"), "approved");
  assert.equal(await task.find("local.txt", { sharedFrom: "B" }), null);
  assert.deepEqual(await task.find("external.txt", { sharedFrom: "B" }),
    { project: "B", source: "shared", relativePath: "shared/external.txt" });
  assert.equal(await task.find("external.txt"), null);
  assert.equal((await task.find("local.txt")).project, "A");
  for (const id of ["C", "", null]) {
    await assert.rejects(task.find("local.txt", { sharedFrom: id }), /not authorized/);
  }
});

test("the host must bind a valid folder and file lookups take leaf names only", async t => {
  const { a, open } = await fixture(t);
  for (const folder of ["", "../B", "review/..", "C:\\elsewhere", "/tmp", "review//other", "missing"]) {
    await assert.rejects(open(folder));
  }
  const workspace = await open("review");
  for (const name of ["", "..", ".", "C:foo", "file:stream", "../B/info", "other\\doc", "/file", "x.", "nul"]) {
    await assert.rejects(workspace.find(name), /single portable/);
  }
  await mkdir(join(a, "review", "conflict"));
  await writeFile(join(workspace.shared, "conflict"), "fallback");
  await assert.rejects(workspace.find("conflict"), /regular file/);
});

test("linked task folders and linked shared directories are not followed", async t => {
  const { a, b, open } = await fixture(t);
  const linkType = process.platform === "win32" ? "junction" : "dir";
  await symlink(b, join(a, "linked"), linkType);
  await assert.rejects(open("linked"), /real directory/);
  await symlink(b, join(a, "shared"), linkType);
  await assert.rejects(open("review"), /real directory/);
});

test("the offline demo shows local, shared, missing and explicit choices", async () => {
  const file = fileURLToPath(new URL("../examples/project-files/demo.mjs", import.meta.url));
  const result = JSON.parse(execFileSync(process.execPath, [file, "--json"], { encoding: "utf8" }));
  const replay = await readFile(new URL("../docs/demo/project-files.html", import.meta.url), "utf8");
  const data = replay.match(/<script id="results" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(data);
  assert.deepEqual(JSON.parse(data[1]), result);
  assert.deepEqual(result, {
    local: { project: "A", source: "current", relativePath: "analysis/quote.csv" },
    fallback: { project: "A", source: "shared", relativePath: "shared/quote.csv" },
    shared: { project: "A", source: "shared", relativePath: "shared/quote.csv" },
    missing: null,
    explicit: { project: "B", source: "shared", relativePath: "shared/template.md" }
  });
});
