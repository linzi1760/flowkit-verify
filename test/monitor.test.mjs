import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createInterface } from "node:readline";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createMonitor } from "../examples/monitor/monitor.mjs";
import { compareCosts, exampleEvents } from "../examples/monitor/scenario.mjs";

const script = fileURLToPath(new URL("../examples/monitor/demo.mjs", import.meta.url));
const run = (...args) => execFileSync(process.execPath, [script, ...args], { encoding: "utf8" });
const event = { project: "one", task: "a", run: 1, seq: 1, title: "Work", model: "Codex",
  state: "running", note: "Started", at: "2026-03-10T12:00:00Z" };
const find = (rows, task) => rows.find(row => row.task === task);

test("two tasks per model keep independent state even with identical titles and sequence numbers", () => {
  const view = createMonitor("one");
  for (const [task, model] of [["a", "Codex"], ["b", "Codex"], ["c", "Gemini"], ["d", "Gemini"]]) {
    view.observe({ ...event, task, model });
  }
  const initial = view.snapshot();
  view.observe({ ...event, seq: 2, state: "paused", note: "Paused" });
  assert.equal(view.snapshot()[0].state, "paused");
  assert.deepEqual(view.snapshot().slice(1), initial.slice(1));
  assert.deepEqual(view.history("missing"), []);
  assert.equal(view.history("a").length, 2);
});

test("a missing or unreviewed prerequisite stays blocked, a confirmed one only makes work ready", () => {
  const view = createMonitor("one");
  view.observe({ ...event, task: "b", model: "Gemini", state: "waiting", after: "a" });
  assert.equal(view.snapshot()[0].state, "waiting");
  view.observe({ ...event, state: "decision" });
  assert.deepEqual(view.snapshot()[1].unblocks, ["b"]);
  view.observe({ ...event, seq: 2, state: "review" });
  assert.equal(view.snapshot()[0].state, "waiting");
  view.observe({ ...event, seq: 3, state: "done" });
  assert.equal(view.snapshot()[0].state, "ready");
  assert.equal(view.history("b").length, 1);
  view.observe({ ...event, run: 2, state: "decision" });
  assert.equal(view.snapshot()[0].state, "waiting");
});

test("a higher sequence in an earlier run and a delayed event in this run only enter history", () => {
  const view = createMonitor("one");
  view.observe(event);
  const next = { ...event, run: 2, seq: 3, model: "Gemini", note: "Checking" };
  assert.equal(view.observe(next), true);
  const current = view.snapshot();
  assert.equal(view.observe({ ...event, seq: 100, at: "2026-03-10T12:03:00Z", state: "done" }), false);
  assert.equal(view.observe({ ...next, seq: 2, state: "review" }), false);
  assert.equal(view.observe(next), false);
  assert.deepEqual(view.snapshot(), current);
  assert.deepEqual(view.history("a").map(e => e.applied), [true, true, false, false]);
  assert.throws(() => view.observe({ ...next, state: "done" }), /Conflicting/);
  assert.throws(() => view.observe({ ...next, seq: 4, model: "Grok" }), /new run/);
  assert.deepEqual(view.snapshot(), current);
});

test("a missed observation preserves progress from this run only", () => {
  const view = createMonitor("one");
  view.observe(event);
  const missing = { ...event, state: "unknown", seq: 2, at: "2026-03-10T12:04:00Z", note: "No response" };
  view.observe(missing);
  view.observe({ ...missing, seq: 3, at: "2026-03-10T12:05:00Z" });
  const [row] = view.snapshot();
  assert.equal(row.state, "unknown");
  assert.equal(row.progressAt, event.at);
  assert.equal(row.progress, event.note);
  assert.notEqual(row.progressAt, row.at);
  view.observe({ ...missing, run: 2, seq: 1 });
  assert.equal(view.snapshot()[0].progressAt, null);
  view.observe({ ...event, run: 2, seq: 2, state: "review", note: "Result received" });
  assert.equal(view.snapshot()[0].progress, "Result received");
});

test("reject malformed and cross-project events without mutating earlier observations", () => {
  const view = createMonitor("one");
  const source = { ...event };
  view.observe(source);
  const before = view.snapshot();
  source.state = "done";
  view.history("a")[0].note = "edited";
  view.snapshot()[0].unblocks.push("phantom");
  for (const change of [{ project: "two" }, { task: " " }, { title: "bad\nline" }, { model: "" },
    { at: "2026-02-31T12:00:00Z" }, { at: null }, { run: 0 }, { seq: 1.5 },
    { seq: Number.MAX_SAFE_INTEGER + 1 }, { state: "ready" }, { state: "waiting" },
    { after: "a", state: "waiting" }, { after: "b" }, { note: "\u001b[0m" }, { note: "x".repeat(501) }]) {
    assert.throws(() => view.observe({ ...event, seq: 2, ...change }));
  }
  assert.deepEqual(view.snapshot(), before);
  assert.equal(view.history("a").length, 1);
});

test("changing team size reverses the cheaper vendor while usage pricing invalidates the method", () => {
  for (const [basis, small, large] of [["gross", [12000, 11520], [14400, 17280]], ["net", [10800, 10368], [12960, 15552]]]) {
    assert.deepEqual(compareCosts(basis, 8).map(cost => cost.annual), small);
    assert.deepEqual(compareCosts(basis, 12).map(cost => cost.annual), large);
    assert.equal(compareCosts(basis, 8, "usage"), null);
  }
  assert.throws(() => compareCosts("gross", -1));
  assert.throws(() => compareCosts("missing", 8));
});

test("Grok unblocks Gemini while four independent tasks keep their state in both languages", () => {
  for (const args of [[], ["--zh"]]) {
    const { initial, gross, calculate, handoff, late, lost, restore } = JSON.parse(run("--json", ...args));
    assert.deepEqual(initial.map(({ task }) => task).sort(), ["fees", "fix", "notes", "seats", "tax", "terms"]);
    for (const model of ["Codex", "Gemini", "Grok"]) {
      assert.equal(initial.filter(row => row.model === model).length, 2);
    }
    assert.equal(find(initial, "tax").model, "Grok");
    assert.equal(find(initial, "fees").model, "Gemini");
    assert.deepEqual(find(initial, "tax").unblocks, ["fees"]);
    assert.equal(find(gross, "fees").state, "ready");
    for (const id of ["fix","notes","seats","terms"]) assert.deepEqual(find(gross, id), find(initial, id));
    assert.equal(find(calculate, "fees").state, "review");
    assert.equal(find(handoff, "fix").model, "Claude Code");
    assert.equal(find(handoff, "seats").model, "Codex");
    assert.deepEqual(late, handoff);
    assert.equal(find(lost, "fix").state, "unknown");
    assert.equal(find(restore, "fix").state, "review");
    assert.match(run(...args), args.length ? /Codex、Gemini、Grok 各处理两项任务/ : /Codex, Gemini and Grok each have two tasks/);
  }
});

test("pause, review and handoff affect only the selected task, including when a model owns two", () => {
  function replay(actions) {
    const view = createMonitor("sample");
    for (const event of exampleEvents(true, actions)) view.observe(event);
    return view;
  }
  const initial = replay([]).snapshot();
  const actions = ["pause", "accept-seats", "receive-terms", "accept-terms"];
  const paused = replay(actions).snapshot();
  assert.equal(find(paused, "fix").state, "paused");
  assert.equal(find(paused, "seats").state, "done");
  assert.equal(find(paused, "terms").state, "done");
  const next = replay([...actions, "resume", "handoff", "late", "lost"]);
  const fix = find(next.snapshot(), "fix");
  assert.equal(fix.model, "Claude Code");
  assert.equal(fix.state, "unknown");
  assert.match(fix.progress, /重跑测试/);
  const late = next.history("fix").filter(e => !e.applied);
  assert.deepEqual(late.map(e => e.model), ["Codex"]);
  for (const task of ["tax", "fees", "notes"]) {
    assert.deepEqual(find(next.snapshot(), task), find(initial, task));
  }
});

test("all six tasks can reach acceptance independently, keeping one row per task", () => {
  const actions = ["net", "accept-seats", "calculate", "accept-fees", "receive-terms", "accept-terms",
    "handoff", "late", "lost", "restore", "accept-fix"];
  for (const zh of [true, false]) {
    const view = createMonitor("sample");
    for (const event of exampleEvents(zh, actions)) view.observe(event);
    const rows = view.snapshot();
    assert.equal(rows.length, 6);
    assert.ok(rows.every(row => row.state === "done" && row.unblocks.length === 0));
    assert.equal(find(rows, "fix").model, "Claude Code");
    assert.equal(find(rows, "fix").run, 2);
    assert.equal(find(rows, "seats").model, "Codex");
    assert.match(view.history("fees").at(-2).note, /10,800.+10,368/);
  }
});

test("old logs keep their original names and do not inject the sample tools", () => {
  const view = createMonitor("older");
  const model = "previous-source";
  view.observe({ ...event, model, project: "older" });
  assert.deepEqual(view.snapshot().map(row => row.model), [model]);
});

test("stdin emits one snapshot per observation, including unchanged rows after a late reply", () => {
  const input = run("--events", "--zh");
  const events = input.trim().split("\n").map(line => JSON.parse(line));
  assert.deepEqual(events, exampleEvents(true, ["gross","calculate","handoff","late","lost","restore"]));
  const result = execFileSync(process.execPath, [script, "--stdin", "--json"], { input, encoding: "utf8" });
  const frames = result.trim().split("\n").map(line => JSON.parse(line));
  assert.equal(frames.length, events.length);
  assert.equal(frames.at(-3).applied, false);
  assert.deepEqual(frames.at(-3).rows, frames.at(-4).rows);
  assert.equal(find(frames.at(-1).rows, "fix").state, "review");
});

test("the monitor reports progress before the producer closes its stream", { timeout: 10000 }, async t => {
  const producer = spawn(process.execPath, [script, "--stdin", "--json"], { windowsHide: true });
  const reader = createInterface({ input: producer.stdout });
  t.after(() => {
    reader.close();
    if (producer.exitCode === null) producer.kill();
  });
  const lines = reader[Symbol.asyncIterator]();
  producer.stdin.write(JSON.stringify(event) + "\n");
  assert.equal(JSON.parse((await lines.next()).value).rows[0].state, "running");
  producer.stdin.write(JSON.stringify({ ...event, task: "b", model: "Gemini", state: "decision" }) + "\n");
  assert.deepEqual(JSON.parse((await lines.next()).value).rows.map(row => row.state), ["running", "decision"]);
  producer.stdin.end();
  assert.equal((await lines.next()).done, true);
});

test("stdin rejects a bad record without echoing its contents or advancing the view", () => {
  for (const bad of ["secret", JSON.stringify({ ...event, project:"secret" })]) {
    const result = spawnSync(process.execPath, [script, "--stdin", "--json"],
      { input: JSON.stringify(event) + "\r\n" + bad + "\r\n", encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /line 2/);
    assert.doesNotMatch(result.stderr, /secret/);
    assert.equal(JSON.parse(result.stdout).rows.length, 1);
  }
});

test("the downloadable page embeds the same monitor and pricing scenario as the CLI", async () => {
  const html = await readFile(new URL("../docs/demo/monitor.html", import.meta.url), "utf8");
  const sources = await Promise.all(["monitor", "scenario"].map(name =>
    readFile(new URL("../examples/monitor/" + name + ".mjs", import.meta.url), "utf8")));
  const embedded = html.split("// BEGIN SHARED SOURCE")[1].split("// END SHARED SOURCE")[0];
  const lf = text => text.trim().replaceAll("\r\n", "\n");
  assert.equal(lf(embedded), sources.map(lf).join("\n\n"));
});
