# Roadmap / 路线图

[English overview](../README.md) · [中文首页](../README.zh-CN.md) · [Architecture](ARCHITECTURE.md) · [架构](ARCHITECTURE.zh-CN.md)

## English

**A skill earns its place when it works on a different task.** The [local method example](../examples/reuse/method.mjs) runs a reviewed check on two simulated tasks and stops when the third needs a different rule. The caller still names the method, chooses its actions and declares its conditions.

### What should a person be able to keep?

| Design goal | A test for future work |
| --- | --- |
| Discover useful past work | Give the system a new goal without naming the old file. It should look for a comparison table in the current folder first, then the project share. Explain the match and flag stale prices. |
| Keep shared files consistent | When a team revises a shared template, show which tasks used the previous version. Keep local edits intact. Even an authorized second project must remain untouched unless the user requests it. |
| Turn corrections into skills | Trace a proposed method to the correction that mattered. It should catch a known error on a different task, pass after the fix and decline a counterexample. |
| Review experience | Reconstruct a month from recorded tasks. Distinguish delivered work, experiments and blockers. Link each proposed lesson to specific decisions and outcomes. |
| Carry a personal system across tools | Start a different project with a new model and platform. Reuse an approved method, handoff order and checks. Keep restricted inputs in the original project. |

### What should become easier during a task?

| Design goal | A test for future work |
| --- | --- |
| Clarify the goal and plan the work | Change one requirement. Confirm only the new uncertainty, preserve unrelated work and show which steps need review. |
| Coordinate agents within a budget | Give the agent a goal, approved tools and a budget. Check that independent steps can proceed, dependent steps wait and extra costs require authorization. |
| [Track parallel tasks across models](ARCHITECTURE.md#tracking-tasks-across-models) | The [offline monitor](../examples/monitor/README.md#english) simulates six tasks across Codex, Gemini and Grok, a handoff to Claude Code and a late reply from Codex. Next, connect two authorized model providers. Verify the task states against their source sessions, including missed updates and reconnection. |
| Track and resume work | Pause one task while another runs. After a restart, show the last observed progress, blocker and next step for both. Keep the paused task paused. |
| Check and correct work | Change an upstream deliverable. Recheck the affected outputs, preserve independent work and record what changed and why. |

The [ledger](LEDGER.md) and [file checks](DELIVERY.md) support parts of these tests. The [architecture](ARCHITECTURE.md) separates the full design from the current release.

## 简体中文

**一项能力值不值得保留，要换个任务试一试。** [本地示例](../examples/reuse/method.mjs)在两个模拟任务中运行同一套检查，第三个任务条件变化时停止复用。目前由调用方指定方法、选定步骤并写明适用条件。

### 哪些积累能随人带走？

| 设计目标 | 接下来怎样验证 |
| --- | --- |
| 成果复用 | 只给新目标，不说旧文件名。能否先在当前文件夹、再在本项目共享目录查找相关比较表，解释推荐理由并指出过期报价？ |
| 项目级共享资产管理 | 共享模板更新后，能否指出哪些任务用了旧版，并保留各自的本地修改？用户没有点名时，即使另一项目已获授权，也不去那里找文件。 |
| 能力沉淀 | 候选方法能否追溯到起作用的那次纠正？换个任务后，能否发现已知错误、在修复后通过，并识别不适用的反例？ |
| 经历沉淀与复盘 | 盘点一个月的任务，能否分清已交付成果、试验和阻塞？每条经验能否追溯到具体决定和结果？ |
| 个人工作体系的积累 | 换项目、模型和平台后，能否沿用已核对的方法、分工顺序和检查标准，同时让受限资料留在原项目？ |

### 做事过程中，哪些负担可以交给系统？

| 设计目标 | 接下来怎样验证 |
| --- | --- |
| 确认需求与编排任务 | 改动一个条件，能否只澄清新增的不确定项，指出哪些步骤受影响，保留无关工作的成果？ |
| 协调多 Agent 与控制成本 | 给定目标、可用工具和预算。能否让独立任务并行、有依赖的任务等待，并在超出费用授权前停下？ |
| [跨模型任务监控](ARCHITECTURE.zh-CN.md#跨模型任务监控) | [离线示例](../examples/monitor/README.md#简体中文)模拟 Codex、Gemini 和 Grok 各处理两项任务，演示把其中一项转交给 Claude Code 后如何处理迟到的旧回复。下一步接入两个获授权的模型平台，对照原会话逐项核实进度，检查更新中断和恢复时的状态。 |
| 监控与恢复 | 暂停一项任务，让另一项继续。重启后能否看清两项任务各自的进展、阻塞和下一步，同时保持原来的暂停状态？ |
| 验收与纠错 | 修改一项上游成果，能否重新检查受影响的产物，保留独立成果，并记录改了什么、为什么改？ |

现有的[工作记录](LEDGER.zh-CN.md)和[文件验收](DELIVERY.zh-CN.md)已能支持部分检查。[整体架构](ARCHITECTURE.zh-CN.md)列出了设计目标和当前开源范围。
