# Changelog / 更新日志

## Unreleased / 尚未发布

- Added a local work ledger, task history lookup, reuse planning and a two-week support report example. Existing verification commands still work.
- 新增本地工作记录、历史查询、按条件复用和两周客服周报示例，保留原有验收命令。

- Added a dependency-aware reference implementation, a four-case demo and a bilingual architecture guide. The single-task CLI and report schema are unchanged.
- Restored the Chinese security policy from the intact documentation copy.
- 新增按依赖关系验收的参考实现、四组可复现实验与双语架构说明。单任务命令和报告格式保持兼容。
- 用完整的文档副本修复根目录安全政策中损坏的中文段落。

## 0.1.0 — Initial release candidate
- Added bilingual CLI help and summaries.
- Added workspace and allowed-path enforcement.
- Added file existence, SHA-256, exact text, and JSON checks.
- Added PASS / FAIL / INCOMPLETE results and JSON reports.
- Added tests and bilingual documentation.
- Explicitly does not execute commands or call model APIs.
