import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const ENGINE_VERSION = "0.1.0";
export const REPORT_SCHEMA_VERSION = "flowkit.verify-report/v1";

const TEXT = {
  en: {
    pass: "PASS", fail: "FAIL", incomplete: "INCOMPLETE",
    summary: "Verification summary", task: "Task", criteria: "Criteria",
    passed: "passed", failed: "failed", incompleteCount: "incomplete",
    checked: "The file was independently checked on disk.",
    pathInvalid: "The path must be a safe relative path.",
    outOfScope: "The path is outside the declared allowed paths.",
    notFound: "The file does not exist.",
    symlink: "Symbolic links are not accepted.",
    notFile: "The target is not a regular file.",
    notDirectory: "A parent path component is not a directory.",
    tooLarge: "The file exceeds the configured size limit.",
    invalidUtf8: "The file is not valid UTF-8 text.",
    hashMismatch: "The SHA-256 hash does not match.",
    textMismatch: "The expected text was not found.",
    invalidJson: "The file contains invalid JSON.",
    unsupported: "This check type is not supported by this version.",
    limitations: [
      "This tool does not execute shell commands or run AI models.",
      "A declared command result is not independently verified by this tool.",
      "Passing checks do not prove semantic correctness or prove that no out-of-scope changes occurred.",
      "This tool is a verifier, not an operating-system sandbox or a digital signature system."
    ]
  },
  "zh-CN": {
    pass: "通过", fail: "未通过", incomplete: "证据不足",
    summary: "验收摘要", task: "任务", criteria: "检查项",
    passed: "通过", failed: "失败", incompleteCount: "证据不足",
    checked: "已对磁盘上的文件进行独立检查。",
    pathInvalid: "路径必须是安全的相对路径。",
    outOfScope: "该路径不在声明的允许范围内。",
    notFound: "文件不存在。",
    symlink: "不接受符号链接。",
    notFile: "目标不是普通文件。",
    notDirectory: "路径中的上级部分不是目录。",
    tooLarge: "文件超过了配置的大小限制。",
    invalidUtf8: "文件不是有效的 UTF-8 文本。",
    hashMismatch: "SHA-256 哈希不匹配。",
    textMismatch: "未找到指定文本。",
    invalidJson: "文件包含无效 JSON。",
    unsupported: "当前版本不支持此检查类型。",
    limitations: [
      "本工具不会执行 Shell 命令，也不会调用 AI 模型。",
      "本工具不会独立验证外部声明的命令执行结果。",
      "检查通过不代表语义一定正确，也不能证明没有发生范围外的文件修改。",
      "本工具是验收器，不是操作系统沙箱或数字签名系统。"
    ]
  }
};

export class TaskFormatError extends Error {
  constructor(message, code = "INVALID_TASK") {
    super(message);
    this.name = "TaskFormatError";
    this.code = code;
  }
}

class CheckFailure extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

function localeOf(value) {
  return value === "zh-CN" ? "zh-CN" : "en";
}

function localized(value, locale) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    return value[locale] || value.en || value["zh-CN"] || "";
  }
  return "";
}

function normalizeRelativePath(value) {
  if (typeof value !== "string" || !value || value.includes("\0")) return null;
  const portable = value.replaceAll("\\", "/");
  if (portable.startsWith("/") || path.posix.isAbsolute(portable) ||
      path.win32.isAbsolute(value) || /^[a-zA-Z]:/.test(portable)) return null;
  const segments = portable.split("/");
  if (segments.some((part) => !part || part === "." || part === ".." || part.includes(":"))) return null;
  return segments.join("/");
}

function normalizeAllowedPath(value) {
  if (typeof value !== "string" || !value) return null;
  const prefix = value.endsWith("/") || value.endsWith("\\");
  const normalized = normalizeRelativePath(prefix ? value.slice(0, -1) : value);
  return normalized ? { path: normalized, prefix } : null;
}

function isAllowed(relativePath, scopes) {
  return scopes.some((scope) => scope.prefix
    ? relativePath === scope.path || relativePath.startsWith(scope.path + "/")
    : relativePath === scope.path);
}

export function validateTask(task) {
  if (!task || typeof task !== "object" || Array.isArray(task)) {
    throw new TaskFormatError("Task must be a JSON object.");
  }
  if (task.schemaVersion !== "flowkit.verify/v1") {
    throw new TaskFormatError("Unsupported or missing schemaVersion.");
  }
  if (typeof task.taskId !== "string" || !task.taskId.trim()) {
    throw new TaskFormatError("taskId must be a non-empty string.");
  }
  if (!Array.isArray(task.allowedPaths) || task.allowedPaths.length === 0) {
    throw new TaskFormatError("allowedPaths must contain at least one path.");
  }
  const scopes = task.allowedPaths.map(normalizeAllowedPath);
  if (scopes.some((scope) => !scope)) {
    throw new TaskFormatError("allowedPaths contains an unsafe or invalid path.");
  }
  if (!Array.isArray(task.criteria) || task.criteria.length === 0) {
    throw new TaskFormatError("criteria must contain at least one check.");
  }
  const ids = new Set();
  for (const item of task.criteria) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new TaskFormatError("Each criterion must be an object.");
    }
    if (typeof item.id !== "string" || !item.id.trim() || ids.has(item.id)) {
      throw new TaskFormatError("Criterion IDs must be non-empty and unique.");
    }
    ids.add(item.id);
    if (typeof item.type !== "string" || typeof item.path !== "string") {
      throw new TaskFormatError("Each criterion must declare a type and path.");
    }
    if (item.required !== undefined && typeof item.required !== "boolean") {
      throw new TaskFormatError("Criterion required must be boolean.");
    }
    if (item.type === "sha256" &&
        (typeof item.expectedSha256 !== "string" || !/^[a-fA-F0-9]{64}$/.test(item.expectedSha256))) {
      throw new TaskFormatError("sha256 requires a 64-character expectedSha256.");
    }
    if (item.type === "text-contains" && typeof item.expectedText !== "string") {
      throw new TaskFormatError("text-contains requires expectedText.");
    }
  }
  return scopes;
}

function isInside(root, target) {
  const relative = path.relative(root, target);
  return relative === "" || (relative !== ".." &&
    !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}

async function readSafeFile(root, relativePath, maxBytes) {
  const parts = relativePath.split("/");
  let current = root;
  for (let i = 0; i < parts.length; i += 1) {
    current = path.join(current, parts[i]);
    let stat;
    try {
      stat = await fs.lstat(current);
    } catch (error) {
      if (error && error.code === "ENOENT") throw new CheckFailure("FILE_NOT_FOUND");
      throw error;
    }
    if (stat.isSymbolicLink()) throw new CheckFailure("SYMLINK_NOT_ALLOWED");
    if (i < parts.length - 1 && !stat.isDirectory()) throw new CheckFailure("PARENT_NOT_DIRECTORY");
    if (i === parts.length - 1 && !stat.isFile()) throw new CheckFailure("NOT_REGULAR_FILE");
  }
  const real = await fs.realpath(current);
  if (!isInside(root, real)) throw new CheckFailure("PATH_OUTSIDE_WORKSPACE");
  const stat = await fs.stat(real);
  if (stat.size > maxBytes) throw new CheckFailure("FILE_TOO_LARGE");
  return fs.readFile(real);
}

function messageFor(code, locale) {
  const t = TEXT[locale];
  const map = {
    INVALID_PATH: t.pathInvalid,
    PATH_OUT_OF_SCOPE: t.outOfScope,
    FILE_NOT_FOUND: t.notFound,
    SYMLINK_NOT_ALLOWED: t.symlink,
    NOT_REGULAR_FILE: t.notFile,
    PARENT_NOT_DIRECTORY: t.notDirectory,
    FILE_TOO_LARGE: t.tooLarge,
    INVALID_UTF8: t.invalidUtf8,
    HASH_MISMATCH: t.hashMismatch,
    TEXT_NOT_FOUND: t.textMismatch,
    INVALID_JSON: t.invalidJson,
    UNSUPPORTED_CHECK: t.unsupported,
    PATH_OUTSIDE_WORKSPACE: t.pathInvalid
  };
  return map[code] || code;
}

async function evaluate(item, scopes, root, maxBytes, locale) {
  const required = item.required !== false;
  const result = {
    id: item.id, type: item.type, label: localized(item.label || item.description, locale),
    path: item.path, required, status: "INCOMPLETE", code: "NOT_EVALUATED", message: ""
  };
  const relative = normalizeRelativePath(item.path);
  if (!relative) {
    result.status = "FAIL"; result.code = "INVALID_PATH";
    result.message = messageFor(result.code, locale); return result;
  }
  if (!isAllowed(relative, scopes)) {
    result.status = "FAIL"; result.code = "PATH_OUT_OF_SCOPE";
    result.message = messageFor(result.code, locale); return result;
  }
  if (!["file-exists", "sha256", "text-contains", "json-valid"].includes(item.type)) {
    result.status = "INCOMPLETE"; result.code = "UNSUPPORTED_CHECK";
    result.message = messageFor(result.code, locale); return result;
  }
  let bytes;
  try {
    bytes = await readSafeFile(root, relative, maxBytes);
  } catch (error) {
    if (!(error instanceof CheckFailure)) throw error;
    result.status = error.code === "FILE_TOO_LARGE" ? "INCOMPLETE" : "FAIL";
    result.code = error.code; result.message = messageFor(error.code, locale); return result;
  }
  result.actualBytes = bytes.length;
  result.evidence = "LOCAL_FILE_CHECK";
  if (item.type === "file-exists") {
    result.status = "PASS"; result.code = "FILE_EXISTS"; result.message = TEXT[locale].checked; return result;
  }
  if (item.type === "sha256") {
    const actual = crypto.createHash("sha256").update(bytes).digest("hex");
    result.expectedSha256 = item.expectedSha256.toLowerCase();
    result.actualSha256 = actual;
    result.status = actual === result.expectedSha256 ? "PASS" : "FAIL";
    result.code = result.status === "PASS" ? "SHA256_MATCH" : "HASH_MISMATCH";
    result.message = result.status === "PASS" ? TEXT[locale].checked : messageFor(result.code, locale);
    return result;
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    result.status = "FAIL"; result.code = "INVALID_UTF8";
    result.message = messageFor(result.code, locale); return result;
  }
  if (item.type === "text-contains") {
    result.status = text.includes(item.expectedText) ? "PASS" : "FAIL";
    result.code = result.status === "PASS" ? "TEXT_FOUND" : "TEXT_NOT_FOUND";
    result.message = result.status === "PASS" ? TEXT[locale].checked : messageFor(result.code, locale);
    return result;
  }
  try {
    JSON.parse(text);
    result.status = "PASS"; result.code = "JSON_VALID"; result.message = TEXT[locale].checked;
  } catch {
    result.status = "FAIL"; result.code = "INVALID_JSON"; result.message = messageFor(result.code, locale);
  }
  return result;
}

export async function verifyTask(task, options = {}) {
  const locale = localeOf(options.locale);
  const scopes = validateTask(task);
  let root;
  try {
    root = await fs.realpath(path.resolve(options.workspace || process.cwd()));
  } catch {
    throw new TaskFormatError("Workspace directory does not exist.", "WORKSPACE_NOT_FOUND");
  }
  if (!(await fs.stat(root)).isDirectory()) {
    throw new TaskFormatError("Workspace path must be a directory.", "WORKSPACE_NOT_DIRECTORY");
  }
  const maxBytes = Number.isInteger(options.maxFileBytes) && options.maxFileBytes > 0
    ? options.maxFileBytes : 10 * 1024 * 1024;
  const criteria = [];
  for (const item of task.criteria) criteria.push(await evaluate(item, scopes, root, maxBytes, locale));
  const required = criteria.filter((item) => item.required);
  let status = "INCOMPLETE";
  if (required.length > 0) {
    if (required.some((item) => item.status === "FAIL")) status = "FAIL";
    else if (required.every((item) => item.status === "PASS")) status = "PASS";
  }
  return {
    schemaVersion: REPORT_SCHEMA_VERSION, engineVersion: ENGINE_VERSION,
    taskId: task.taskId, title: localized(task.title, locale), goal: localized(task.goal, locale),
    locale, status, evaluatedAt: new Date().toISOString(), workspace: ".",
    counts: {
      pass: criteria.filter((item) => item.status === "PASS").length,
      fail: criteria.filter((item) => item.status === "FAIL").length,
      incomplete: criteria.filter((item) => item.status === "INCOMPLETE").length,
      required: required.length, optional: criteria.length - required.length
    },
    criteria, limitations: TEXT[locale].limitations
  };
}

export async function verifyTaskFile(taskFile, options = {}) {
  let task;
  try {
    task = JSON.parse(await fs.readFile(path.resolve(taskFile), "utf8"));
  } catch (error) {
    if (error instanceof SyntaxError) throw new TaskFormatError("Task file contains invalid JSON.", "INVALID_TASK_JSON");
    if (error && error.code === "ENOENT") throw new TaskFormatError("Task file does not exist.", "TASK_FILE_NOT_FOUND");
    throw error;
  }
  return verifyTask(task, options);
}

export function renderSummary(report) {
  const t = TEXT[report.locale];
  const status = report.status === "PASS" ? t.pass : report.status === "FAIL" ? t.fail : t.incomplete;
  return [
    "FlowKit Verify " + report.engineVersion,
    t.summary + ": " + status,
    t.task + ": " + (report.title || report.taskId),
    t.criteria + ": " + report.counts.pass + " " + t.passed + ", " +
      report.counts.fail + " " + t.failed + ", " + report.counts.incomplete + " " + t.incompleteCount
  ].join("\n");
}
