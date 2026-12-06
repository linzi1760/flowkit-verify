# Roadmap / 路线图

## English

### v0.1.0 — Initial reference implementation
- Bilingual CLI help and summaries.
- Workspace and allowed-path checks.
- File existence, SHA-256, exact text, and JSON validation.
- Machine-readable JSON report.
- No model API or arbitrary command execution.

### Candidate next steps (not implemented)
1. Git diff scope checks with explicit repository-root binding.
2. Signed evidence manifests and report verification.
3. Pluggable validators with a strict, non-executable contract.
4. Browser evidence adapters.
5. Agent adapter examples for OpenCode and Codex.
6. Benchmark fixtures for false-pass, scope-violation, and recovery scenarios.

A roadmap item is not a shipped capability. Each item must have an implementation, tests, security review, and documentation before being marked complete.

## 简体中文

### v0.1.0 — 首个参考实现
- CLI 帮助和摘要支持中英文。
- 工作区及允许路径检查。
- 文件存在性、SHA-256、精确文本和 JSON 检查。
- 机器可读 JSON 报告。
- 不调用模型 API，不执行任意命令。

### 候选后续方向（尚未实现）
1. 在明确绑定仓库根目录的前提下检查 Git diff 范围。
2. 签名证据清单和报告验证。
3. 采用严格、不可执行合同的可插拔验证器。
4. 浏览器证据适配器。
5. OpenCode 和 Codex 的 Agent 适配示例。
6. 针对错误 PASS、范围越权和失败恢复的 Benchmark 测试夹具。

路线图中的项目不代表已经交付。每项能力必须先具备实现、测试、安全审查和文档，才能标记为完成。
