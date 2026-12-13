import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verifyPlan } from "../../src/verify-plan.mjs";

const args = process.argv.slice(2);
const compare = args.includes("--compare");
const locale = args.includes("--zh") ? "zh-CN" : "en";
const plan = JSON.parse(await readFile(new URL("./plan.json", import.meta.url), "utf8"));
const reviewed = '{"approved":true}\n';
const changed = '{"approved":null}\n';

// Keep the trusted digest outside the workspace. Never "fix" a mismatch by
// replacing the expected digest with a hash of the candidate under test.
const extraCheck = structuredClone(plan);
extraCheck.find(node => node.task.taskId === "page").task.criteria.push({
  id: "click", type: "browser-behavior", path: "index.html"
});

async function runDemo() {
  const workspace = await mkdtemp(join(tmpdir(), "flowkit-demo-"));
  try {
    await writeFile(join(workspace, "index.html"), "<h1>Release notes</h1><button>Download</button>\n");
    await writeFile(join(workspace, "handoff.txt"), "Open index.html\n");
    if (compare) {
      // Both plans inspect the very same file. Only the second pins its bytes.
      await writeFile(join(workspace, "approval.json"), changed);
      const pinned = structuredClone(plan);
      const { criteria } = pinned.find(node => node.task.taskId === "approval").task;
      criteria.unshift({ id: "exists", type: "file-exists", path: "approval.json" });
      const basic = structuredClone(pinned);
      const approval = basic.find(node => node.task.taskId === "approval").task;
      approval.criteria = approval.criteria.filter(check => check.type !== "sha256");
      return {
        basic: await verifyPlan(basic, { workspace, locale }),
        pinned: await verifyPlan(pinned, { workspace, locale })
      };
    }
    async function evaluate(bytes, nodes = plan) {
      await writeFile(join(workspace, "approval.json"), bytes);
      return verifyPlan(nodes, { workspace, locale });
    }
    return {
      reviewed: await evaluate(reviewed),
      changed: await evaluate(changed),
      restored: await evaluate(reviewed),
      unsupported: await evaluate(reviewed, extraCheck)
    };
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
}

const runs = await runDemo();
if (args.includes("--json")) {
  console.log(JSON.stringify(runs, null, 2));
} else {
  const zh = locale === "zh-CN";
  console.log(zh ? "FlowKit  /  交付验收演示" : "FlowKit  /  Delivery checks");
  console.log(zh
    ? "approval.json  ·  true → null  ·  两个版本都是 18 字节的合法 JSON"
    : "approval.json  ·  true → null  ·  both valid JSON, both 18 bytes");
  if (compare) {
    console.log(zh
      ? "basic 检查文件存在和 JSON 语法。pinned 在此基础上核对复核版的 SHA-256。"
      : "basic checks existence and JSON syntax. pinned also checks the reviewed SHA-256.");
  }
  console.log("\nScenario       approval      page          handoff       result");
  for (const [scenario, run] of Object.entries(runs)) {
    const nodes = run.nodes.map(node => node.status.padEnd(14)).join("");
    console.log(scenario.padEnd(15) + nodes + run.status);
    for (const { report } of run.nodes) {
      for (const check of report?.criteria ?? []) {
        if (check.status === "PASS") continue;
        console.log("  ↳ " + check.code + "  " + check.message);
        if (check.actualSha256) {
          console.log("    SHA-256  " + check.expectedSha256.slice(0, 12) + " → " + check.actualSha256.slice(0, 12));
        }
      }
    }
  }
  console.log(zh
    ? "\nBLOCKED 表示上游未通过，下游未执行。加 --json 查看完整报告。"
    : "\nBLOCKED means the dependent check did not run. Add --json for full reports.");
}
