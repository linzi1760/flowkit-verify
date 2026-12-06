#!/usr/bin/env node
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ENGINE_VERSION, TaskFormatError, renderSummary, verifyTaskFile } from "./verify.mjs";

const HELP = {
  en: "FlowKit Verify " + ENGINE_VERSION + "\n\nEvidence-first verification for AI agent task deliveries.\n\nUsage:\n  flowkit-verify verify <task.json> [options]\n\nOptions:\n  --workspace <dir>     Workspace root to inspect\n  --locale <en|zh-CN>   Output language (default: en)\n  --out <file>          Write JSON report to a file\n  --json                Print full JSON report\n  --max-file-bytes <n>  Maximum inspected file size\n  --help                Show help\n  --version             Show version\n\nExit codes: 0 PASS, 1 FAIL, 2 INCOMPLETE, 64 invalid input, 70 internal error.\nThe verifier does not execute shell commands or call model APIs.",
  "zh-CN": "FlowKit Verify " + ENGINE_VERSION + "\n\n面向 AI Agent 任务交付的证据化验收工具。\n\n用法：\n  flowkit-verify verify <task.json> [选项]\n\n选项：\n  --workspace <目录>    要检查的工作区\n  --locale <en|zh-CN>   输出语言（默认：en）\n  --out <文件>          写入 JSON 验收报告\n  --json                输出完整 JSON 报告\n  --max-file-bytes <n>  单个文件最大检查字节数\n  --help                显示帮助\n  --version             显示版本\n\n退出码：0 通过，1 未通过，2 证据不足，64 输入无效，70 内部错误。\n验收器不会执行 Shell 命令或调用模型 API。"
};

function parseArgs(argv) {
  const args = [...argv];
  const options = { locale: "en", workspace: process.cwd(), out: null, json: false, maxFileBytes: 10 * 1024 * 1024 };
  let help = false;
  let version = false;
  let command = null;
  if (args[0] === "--help" || args[0] === "-h" || args[0] === "help") {
    help = true;
    args.shift();
  } else if (args[0] === "--version" || args[0] === "-v") {
    version = true;
    args.shift();
  } else {
    command = args.shift();
  }
  const taskFile = command === "verify" && args[0] && !args[0].startsWith("-") ? args.shift() : null;
  while (args.length) {
    const flag = args.shift();
    if (flag === "--json") options.json = true;
    else if (["--locale", "--workspace", "--out", "--max-file-bytes"].includes(flag)) {
      const value = args.shift();
      if (!value) throw new Error("Missing value for " + flag);
      if (flag === "--locale") options.locale = value;
      if (flag === "--workspace") options.workspace = value;
      if (flag === "--out") options.out = value;
      if (flag === "--max-file-bytes") {
        options.maxFileBytes = Number(value);
        if (!Number.isInteger(options.maxFileBytes) || options.maxFileBytes <= 0) throw new Error("--max-file-bytes must be positive.");
      }
    } else if (flag === "--help" || flag === "-h") help = true;
    else if (flag === "--version" || flag === "-v") version = true;
    else throw new Error("Unknown option: " + flag);
  }
  if (!["en", "zh-CN"].includes(options.locale)) throw new Error("--locale must be en or zh-CN.");
  return { help, version, command, taskFile, options };
}

async function main() {
  let parsed;
  try { parsed = parseArgs(process.argv.slice(2)); }
  catch (error) { process.stderr.write(error.message + "\n"); process.exitCode = 64; return; }
  const locale = parsed.options.locale;
  if (parsed.version) { process.stdout.write(ENGINE_VERSION + "\n"); return; }
  if (parsed.help || !parsed.command) { process.stdout.write(HELP[locale] + "\n"); return; }
  if (parsed.command !== "verify" || !parsed.taskFile) {
    process.stderr.write(locale === "zh-CN" ? "用法错误：请使用 verify <task.json>。\n" : "Usage error: use verify <task.json>.\n");
    process.exitCode = 64; return;
  }
  try {
    const report = await verifyTaskFile(parsed.taskFile, parsed.options);
    if (parsed.options.out) {
      const output = path.resolve(parsed.options.out);
      await fs.mkdir(path.dirname(output), { recursive: true });
      await fs.writeFile(output, JSON.stringify(report, null, 2) + "\n", "utf8");
    }
    process.stdout.write((parsed.options.json ? JSON.stringify(report, null, 2) : renderSummary(report)) + "\n");
    process.exitCode = report.status === "PASS" ? 0 : report.status === "FAIL" ? 1 : 2;
  } catch (error) {
    const prefix = error instanceof TaskFormatError
      ? (locale === "zh-CN" ? "任务或工作区无效" : "Invalid task or workspace")
      : (locale === "zh-CN" ? "内部错误" : "Internal error");
    process.stderr.write(prefix + ": " + error.message + "\n");
    process.exitCode = error instanceof TaskFormatError ? 64 : 70;
  }
}

const invoked = process.argv[1]
  ? await fs.realpath(path.resolve(process.argv[1])).catch(() => path.resolve(process.argv[1]))
  : "";
const own = await fs.realpath(fileURLToPath(import.meta.url));
if (invoked === own) await main();
