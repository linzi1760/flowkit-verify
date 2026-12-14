# Roadmap / 路线图

## English

**The test for each change is what the next task can use.** In the [two-week support report](../examples/reuse/demo.mjs), the template and counting rule carry over, the count changes and the prior total remains available for comparison.

### Available in this source tree

The [work ledger](ARCHITECTURE.md) records steps, reasons and assets within a project. The caller supplies version labels and verification decisions. [File and dependency checks](SPEC.md) support delivery when specific artifacts need checking.

### Proposed next steps

| Priority | What to add | A case that should work |
|---|---|---|
| 1. Source material | Link a result to the particular source revision and excerpt used. | A corrected export tells a reader which weekly total needs review. |
| 2. Decisions | Track when a rule took effect, what it replaced and why. | If support switches from ticket counts to customer counts, show the change before comparing weeks. |
| 3. Reuse across tasks | Show the chain from a source task to later uses of an asset. | A revised template identifies affected reports without discarding a still-valid counting rule. |

Have two tasks that share some work? [Share a synthetic example](https://github.com/linzi1760/flowkit-verify/issues/new) with the original decision, what changed and which result you would keep.

## 简体中文

**每项改动都要回答，下一次工作能用上什么？** 在[两周客服周报](../examples/reuse/demo.mjs)里，模板和统计口径可以继续用，工单数需要重算，上周的数字仍有对照价值。

### 当前源码

[工作记录](ARCHITECTURE.zh-CN.md)按项目保存步骤、理由和资产。调用方提供版本标记与核对结论。交付时如需检查特定文件，可以使用[文件与依赖验收](SPEC.md)。

### 接下来希望验证的方向

| 优先级 | 准备补充的能力 | 怎样判断它有用 |
|---|---|---|
| 1. 原始资料 | 将结果关联到实际使用的资料版本和具体片段 | 导出数据更正后，读者能找到需要复核的那一周工单数 |
| 2. 决定 | 记录口径何时生效、替代了什么、为何改变 | 统计对象从工单变成客户时，先说明口径变化，再决定两周数字能否比较 |
| 3. 跨任务复用 | 展示一项资产从来源任务到后续各次使用的关系 | 模板修订时，能找到受影响的周报，同时保留仍然适用的统计口径 |

欢迎用[两次相关工作的合成样例](https://github.com/linzi1760/flowkit-verify/issues/new)说明当初做了什么决定、后来什么变了、你希望保留哪项成果。
