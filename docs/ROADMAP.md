# Roadmap / 路线图

[English overview](../README.md) · [中文首页](../README.zh-CN.md) · [Architecture](ARCHITECTURE.md) · [架构](ARCHITECTURE.zh-CN.md)

## English

**Can a second task use a method learned on the first?** The [local example](../examples/reuse/method.mjs) runs a reviewed action sequence on two simulated tasks. A third task changes the requirements and stops reuse. The caller still identifies the sequence and supplies the conditions.

### Questions to test next

| Question | A useful test |
| --- | --- |
| Which part of the process deserves to become a skill? | Compare the failure with the correction. Can a reviewer trace the proposed method back to the exact action and evidence? |
| Does it work beyond the first case? | Replay the candidate on a different input. It should expose a known fault, pass on the fix and decline a counterexample. |
| Can another agent use it without the original chat? | Give the agent only the goal, method, allowed tools and new materials. Inspect which step still needs explanation. |
| When should a method change or retire? | Revise one rule. Identify the affected tasks, retain the old rationale and check a replacement before using it. |
| Can a person follow the work across sessions? | Pause one task while another runs. Check whether the owner, blocker and next action stay visible without resuming paused work. |

The [ledger](LEDGER.md) and [file checks](DELIVERY.md) support these experiments. The broader [architecture](ARCHITECTURE.md) describes the intended workbench.

## 简体中文

**换一个任务，还能不能用上次验证过的方法？** [本地示例](../examples/reuse/method.mjs)在两个模拟任务中运行同一套检查，第三个任务条件变化时停止复用。目前由调用方选定步骤并写明适用条件。

### 接下来要验证的问题

| 问题 | 如何验证 |
| --- | --- |
| 过程里哪一步值得沉淀为 Skill？ | 对比错误和修正，检查复核者能否从候选方法追溯到具体动作和证据 |
| 换个场景，方法还有效吗？ | 更换输入。方法应能发现已知错误、在修复后通过，并识别不适用的反例 |
| 换个 Agent，能接手吗？ | 只提供目标、做法、允许使用的工具和新材料，观察哪些步骤仍需重新解释 |
| 方法何时需要修改或停用？ | 改变一项规则，找出受影响的任务，保留旧依据，核对新方法后再采用 |
| 跨会话协作时，用户能否掌握进度？ | 暂停一项任务，让另一项继续。检查能否看清各自的负责人、阻塞原因和下一步，同时保持暂停状态 |

现有的[工作记录](LEDGER.zh-CN.md)和[文件验收](DELIVERY.zh-CN.md)为这些试验提供基础。[整体架构](ARCHITECTURE.zh-CN.md)说明工作台的设计方向。
