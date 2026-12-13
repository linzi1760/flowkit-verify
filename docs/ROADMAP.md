# Roadmap / 路线图

## English

### Focus
Make agent handoffs reproducible across tools, starting with evidence a reader can inspect on their own machine. Foundation model training, provider rankings and a hosted agent console are outside this repository.

### Current source tree
- [Dependency-aware verification](ARCHITECTURE.md) checks a plan before reading artifacts and names the prerequisites that held up a handoff.
- [Four reproducible cases](../examples/delivery/demo.mjs) cover a trusted baseline, a same-size change, recovery and a missing evaluator. This is a small fixture set. It does not measure agent performance.

### Where a contribution would help most
1. **A real handoff, reduced to synthetic files.** Supply a plausible failure and the evidence that should catch it. Include a case that should still pass.
2. **One agent adapter.** Demonstrate an external runner checking a pinned snapshot after the worker exits. Show what happens when a check fails or cannot run.
3. **Recovery with versioned evidence.** A changed upstream file must invalidate affected reports. An unrelated change should leave other branches reusable. Rechecking all eligible nodes remains the baseline.

[Submit a case](https://github.com/linzi1760/flowkit-verify/issues/new?template=delivery_case.md) · [Earlier demo assets](demo/README.md) · [v0.1.0 launch materials](launch/LAUNCH-KIT.md)

### v0.1.0 — Initial reference implementation
- Bilingual CLI help and summaries.
- Workspace and allowed-path checks.
- File existence, SHA-256, exact text, and JSON validation.
- Machine-readable JSON report.
- No model API or arbitrary command execution.

### Further ideas under consideration
1. Git diff scope checks with explicit repository-root binding.
2. Signed evidence manifests and report verification.
3. Pluggable validators with a strict, non-executable contract.
4. Browser evidence adapters.
5. Agent adapter examples for OpenCode and Codex.
6. Benchmark fixtures for false-pass, scope-violation, and recovery scenarios.

A roadmap item is not a shipped capability. Each item must have an implementation, tests, security review, and documentation before being marked complete.

## 简体中文

### 主线
让不同工具之间的 Agent 交付可以复验，优先开放读者能在本机核对的证据。基础模型训练、模型排名和托管控制台不在本仓库范围内。

### 当前源码
- [依赖验收](ARCHITECTURE.zh-CN.md)先校验计划，再读取文件。交接暂停时能够指出直接阻断它的上游。
- [四组可复现案例](../examples/delivery/demo.mjs)覆盖原始基准、等长替换、恢复和检查能力缺失。样例数量有限，不能用来评价 Agent 性能。

### 优先邀请合作的方向
1. **提供真实交接问题的合成样例。** 给出一个容易漏掉的错误和识别它所需的证据，再给出一个应当正常通过的例子。
2. **接入一种 Agent 工具。** 演示执行者退出后，外部程序如何检查固定版本的文件。展示检查失败或无法执行时的处理。
3. **按版本恢复。** 上游变化后，依赖它的旧报告应当失效，无关报告应能复用。当前所有可运行节点都会重新检查。

[提交案例](https://github.com/linzi1760/flowkit-verify/issues/new?template=delivery_case.md) · [早期演示](demo/README.md) · [v0.1.0 推广素材](launch/LAUNCH-KIT.md)

### v0.1.0 — 首个参考实现
- CLI 帮助和摘要支持中英文。
- 工作区及允许路径检查。
- 文件存在性、SHA-256、精确文本和 JSON 检查。
- 机器可读 JSON 报告。
- 不调用模型 API，不执行任意命令。

### 其他待评估方向
1. 在明确绑定仓库根目录的前提下检查 Git diff 范围。
2. 签名证据清单和报告验证。
3. 采用严格、不可执行合同的可插拔验证器。
4. 浏览器证据适配器。
5. OpenCode 和 Codex 的 Agent 适配示例。
6. 针对错误 PASS、范围越权和失败恢复的 Benchmark 测试夹具。

路线图中的项目不代表已经交付。每项能力必须先具备实现、测试、安全审查和文档，才能标记为完成。
