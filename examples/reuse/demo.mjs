import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { startWeek, nextWeek } from "./weekly.mjs";

const { values: args } = parseArgs({ options: {
  store: { type: "string" }, week: { type: "string" },
  json: { type: "boolean" }, zh: { type: "boolean" }
} });
if ((args.week && (!args.store || !["1", "2"].includes(args.week))) ||
    args.store === "" || args.week === "") {
  throw new Error("Use --store <directory> [--week 1|2] or omit both flags.");
}
const root = args.store ?? await mkdtemp(join(tmpdir(), "flowkit-reuse-"));
try {
  const report = {};
  if (args.week !== "2") report.first = await startWeek(root);
  if (args.week !== "1") report.second = await nextWeek(root);
  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    if (report.first) {
      const { messages, saved } = report.first;
      const tickets = saved.assets.find(asset => asset.key === "total").content;
      console.log(args.zh
        ? "第 1 周  ·  " + messages.length + " 条消息，" + tickets + " 张工单。追问会重复出现，按工单 ID 去重。"
        : "Week 1  ·  " + messages.length + " messages, " + tickets + " tickets. Follow-ups share a ticket ID.");
    }
    if (report.second) {
      const { plan, baseline, total, delta, messages } = report.second;
      for (const item of plan) {
        console.log("  " + item.key.padEnd(11) + item.status.padEnd(10) + item.sourceRun +
          (item.changed.length ? "  (" + item.changed.join(", ") + ")" : ""));
      }
      const change = (delta > 0 ? "+" : "") + delta;
      console.log(args.zh
        ? "第 2 周  ·  " + messages.length + " 条消息，" + total + " 张工单。上周 " + baseline + " 张，本周变化 " + change + "。"
        : "Week 2  ·  " + messages.length + " messages, " + total + " tickets. Last week " + baseline + ", change " + change + ".");
    }
    if (args.store) console.log(args.store);
  }
} finally {
  if (args.store === undefined) await rm(root, { recursive: true, force: true });
}
