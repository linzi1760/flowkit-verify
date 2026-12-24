import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { createMonitor, stateLabel } from "./monitor.mjs";
import { exampleEvents } from "./scenario.mjs";

const { values: { zh, json, stdin, events } } = parseArgs({
  options: Object.fromEntries(["zh", "json", "stdin", "events"].map(key => [key, { type: "boolean" }]))
});

function show(rows, heading) {
  console.log("\n" + heading);
  const titles = new Map(rows.map(row => [row.task, row.title]));
  for (const row of rows) {
    const parts = [row.at, row.model, row.title + " [" + row.task + "]", stateLabel(row.state, zh), row.note];
    if (row.after) parts.push((zh ? "前置任务 " : "Prerequisite ") + (titles.get(row.after) ?? row.after));
    if (row.unblocks.length) parts.push((zh ? "影响 " : "Blocks ") + row.unblocks.map(id => titles.get(id)).join(", "));
    if (row.state === "unknown" && row.progressAt) parts.push(row.progressAt, row.progress);
    console.log(parts.join("  ·  "));
  }
}

async function stream() {
  let monitor, lineNumber = 0;
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  try {
    for await (const line of lines) {
      ++lineNumber;
      if (!line.trim()) continue;
      const event = JSON.parse(line);
      monitor ??= createMonitor(event.project);
      const applied = monitor.observe(event);
      const rows = monitor.snapshot();
      if (json) console.log(JSON.stringify({ applied, rows }));
      else show(rows, applied ? (zh ? "收到进展" : "Update") : (zh ? "旧消息或重复消息，当前进度不变" : "Late or duplicate event, no change"));
    }
    if (!monitor) throw new Error("Empty input.");
  } catch {
    // Keep untrusted event contents and partial records out of diagnostics.
    console.error(zh ? "无法读取任务记录，请检查第 " + lineNumber + " 行。" : "Invalid task stream at line " + lineNumber + ".");
    process.exitCode = 1;
  }
}

if (events && (stdin || json)) {
  console.error("Use --events alone or with --zh.");
  process.exitCode = 1;
} else if (stdin) {
  await stream();
} else {
  const stages = [
    ["initial", "Codex、Gemini、Grok 各处理两项任务（模拟数据）", "Codex, Gemini and Grok each have two tasks (synthetic data)"],
    ["gross", "确认按含税价比较，年费可以计算", "Tax basis confirmed, ready to calculate"],
    ["calculate", "按最低购买量核算年费，等待验收", "Minimum seats applied, costs awaiting review"],
    ["handoff", "Codex 将修复任务交给 Claude Code", "Claude Code takes over the fix from Codex"],
    ["late", "Codex 迟到的回复只记入历史", "The late Codex reply stays in history"],
    ["lost", "本次检查无响应，保留最近进展", "No response, keep last progress"],
    ["restore", "已收到测试结果，仍需验收", "Tests received, review required"]
  ];
  const sample = exampleEvents(zh, stages.slice(1).map(([id]) => id));
  const monitor = createMonitor(sample[0].project);
  const frames = {};
  let offset = 0;
  for (const [index, [id, cn, en]] of stages.entries()) {
    const end = sample.length - stages.length + index + 1;
    while (offset < end) {
      const event = sample[offset++];
      monitor.observe(event);
      if (events) console.log(JSON.stringify(event));
    }
    frames[id] = monitor.snapshot();
    if (!events && !json) show(frames[id], zh ? cn : en);
  }
  if (json) console.log(JSON.stringify(frames));
}
