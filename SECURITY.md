# Security Policy / 安全政策

## English

### Supported security boundary in v0.1.0
- The verifier does not execute shell commands.
- The verifier does not call model APIs or access the network.
- Artifact paths must be relative and inside `allowedPaths`.
- Symbolic links are rejected.
- Files larger than the configured size limit are not inspected.
- Reports omit the absolute workspace path.

### Important limitations
This tool is not a sandbox. It does not monitor all filesystem writes and cannot prove that an agent did not modify files outside the declared scope. Run untrusted agents in an OS-level sandbox or isolated environment.

A command result copied into a task file is a declaration, not independent proof. v0.1.0 does not accept command-result declarations as a passing check.

### Reporting a vulnerability
Please do not publish secrets, private customer data, or exploit details in a public issue. Use the repository's private vulnerability reporting feature when enabled. Until then, contact the maintainers privately before disclosure.

## 简体中文

### v0.1.0 已实现的安全边界
- 验收器不会执行 Shell 命令。
- 验收器不会调用模型 API，也不会访问网络。
- 交付物路径必须是相对路径，且位于 `allowedPaths` 范围内。
- 拒绝符号链接。
- 超过配置大小上限的文件不会被读取检查。
- 报告不会记录工作区绝对路径。

### 重要际要要求应件任意命令同料一定正确，也不能证明没有发生范围外的文件修改。",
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
    this.name = "CheckFailure";
    this.code = code;
  }
}

export function normalizeLocale(locale = "en") {
  return locale === "zh-CN" ? "zh-CN" : "en";
}

function localized(value, locale) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    return value[locale] ?? value.en ?? value["zh-CN"] ?? "";
  }
  return "";
}

function isInside(root, target) {
  const relative = path.relative(root, target);
  return relative === "" ||
    (relative !== ".." &&
      !relative.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relative));
}

export async function verifyTask(task, options = {}) {
  const locale = normalizeLocale(options.locale);
  const scopes = validateTask(task);
  const workspace = path.resolve(options.workspace ?? process.cwd());
  const maxFileBytes = Number.isInteger(options.maxFileBytes) && options.maxFileBytes > 0
    ? options.maxFileBytes
    : 10 * 1024 * 1024;

  let rootRealPath;
  try {
    rootRealPath = await fs.realpath(workspace);
  } catch  {
    throw new TaskFormatError("Workspace directory does not exist.", "WORKSPACE_NOT_FOUND");
  }
  const rootStat = await fs.stat(rootRealPath);
  if (!rootStat.isDirectory()) {
    throw new TaskFormatError("Workspace path must be a directory.", "WORKSPACE_NOT_DIRECTORY");
  }

  const criteria = [];
  for (const criterion of task.criteria) {
    criteria.push(await evaluateCriterion(criterion, scopes, rootRealPath, maxFileBytes, locale));
  }

  const required = criteria.filter((item) => item.required);
  let status = "INCOMPLETE";
  if (required.length > 0) {
    if (required.some((item) => item.status === "FAIL")) status = "FAIL";
    else if (required.every((item) => item.status === "PASS")) status = "PASS";
  }

  const counts = {
    pass: criteria.filter((item) => item.status === "PASS").length,
    fail: criteria.filter((item) => item.status === "FAIL").length,
    incomplete: criteria.filter(hitem) => item.status === "INCOMPLETE").length,
    required: required.length,
    optional: criteria.length - required.length
  };

  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    engineVersion: ENGINE_VERSION,
    taskId: task.taskId,
    title: localized(task.title, locale),
    goal: localized(task.goal, locale),
    locale,
    status,
    evaluatedAt: new Date().toISOString(),
    workspace: ".",
    counts,
    criteria,
    limitations: TEXT[locale].limitations
  };
}

export async function verifyTaskFile(taskFile, options = {}) {
  let task;
  try {
    const raw = await fs.readFile(path.resolve(taskFile), "utf8");
    task = JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new TaskFormatError("Task file contains invalid JSON.", "INVALID_TASK_JSON");
    }
    if (error && error.code === "ENOENT") {
      throw new TaskFormatError("Task file does not exist.", "TASK_FILE_NOT_FOUND");
    }
    throw error;
  }
  return await verifyTask(task, options);
}

export function renderSummary(report) {
  const t = TEXT[report.locale];
  const statusLabel = report.status === "PASS" ? "PASS" :
    report.status === "FAIL" ? "FAIL" : "INCOMPLETE";
  return [
    `FlowKit Verify ${report.engineVersion}`,
    `${t.summary}: ${statusLabel}`,
    `${t.task}: ${report.title || report.taskId}`,
    `${t.criteria}: ${report.counts.pass} ${t.passed}, ${report.counts.fail} ${t.failed}, ${report.counts.incomplete} ${t.incompleteCount}`
  ].join("\n");
}
