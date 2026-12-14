# FlowKit 如何决定一次交付能否继续

[回到首页](../README.zh-CN.md) · [English](DELIVERY.md) · [源码](../src/verify-plan.mjs) · [可复现计划](../examples/delivery/plan.json)

我把一个 Agent 任务拆成两条线。**工作流**决定谁做什么，**验收流程**决定哪一版成果满足哪些条件。换模型、换工具或让人接手，都不该让验收标准跟着改变。

## 系统边界

```mermaid
flowchart TB
  G["用户目标与授权范围"] --> P["交付计划 · 产物 / 依赖 / 验收条件"]
  P --> W["执行者 · 人、工具或 Agent"]
  W --> S["固定待交付文件版本"]
  P --> T["独立保管验收条件与复核摘要"]
  subgraph V["FlowKit Verify · 本仓库"]
    D["校验任务和依赖图"] --> F["从工作区读取文件并逐项核对"]
    F --> R["按依赖汇总节点报告与阻断原因"]
  end
  T --> D
  S --> F
  R --> H{"调用方决定"}
  H -->|"通过"| A["交付同一版文件并留存依据"]
  H -->|"失败"| B["修正产物并重验"]
  H -->|"证据不足"| C["补充检查能力或人工复核"]
  B --> S
```

图中框外是宿主应承担的职责。它可以把编程、内容、研究或办公任务转成产物和验收条件，安排执行者与独立复核人。**文件验收模块从已定义的计划和工作区开始，到报告结束。** 它不派工、不锁定或复制用户的工作区，也不会发送、发布或自动修改文件。

## 宿主怎样编排一项真实任务

假设用户要修改下载页面，保留说明文案，并验证下载按钮。下面是完整 FlowKit 的参考设计。它说明验收器应该接在哪里，便于其他项目只采用其中一层。

| 层次 | 宿主负责的决定 | 留给下一步的依据 |
|---|---|---|
| 目标与权限 | 只允许修改页面。把“保留原文”和“按钮可用”分别写成条件 | 任务 ID、计划版本、授权范围 |
| 任务拆分 | 内容复核和页面检查可以分别进行，交付依赖两者 | 有向无环图、每个节点的输入版本与负责人 |
| 执行与资源 | 选择能完成当前节点的工具，限定调用预算。需要外发时先取得相应授权 | 尝试 ID、调用结果、候选文件 |
| 复核与验收 | 复核人确认内容。文件检查器核对版本，浏览器检查器验证下载行为 | 与候选版本绑定的报告、未完成条件 |
| 返工与交付 | 仅在预算内处理可修复的问题。重新验收后交付同一版本 | 产物快照、验收依据、仍未解决的事项 |

**为什么不能对所有失败直接重试？** 文件摘要不匹配时，可以在工作区内恢复文件后重验。向外部服务提交后连接中断，结果可能已经生效。此时应按原尝试 ID 查询，未查清前暂停重发。若缺的是浏览器证据，重复检查 HTML 也不会补上它。这三种恢复方式由宿主区分。

## 一个会漏过的错误

复核时的文件是 `{"approved":true}`，交接时变成了 `{"approved":null}`。两者末尾都有一个 LF 换行。下面的数字可以用 `node examples/delivery/demo.mjs --json` 重算。

| 观察 | 复核版 | 被替换的版本 |
|---|---|---|
| 文件名 | approval.json | approval.json |
| UTF-8 字节数 | 18 | 18 |
| JSON 语法 | 通过 | 通过 |
| SHA-256 前 12 位 | `e5db55f55a3c` | `561944be7d43` |
| 是否允许执行交接检查 | 是，页面检查也通过时 | 否，原因是 `HASH_MISMATCH` |

程序比较完整的 64 位十六进制摘要。摘要能证明所读字节是否匹配基准。谁有权审批、基准内容是否正确，由调用方负责。若执行者也能改写基准，重新计算摘要就失去了独立复验的意义。

## 从实现看取舍

1. **先校验计划，再读成果。** [verifyPlan](../src/verify-plan.mjs) 先校验每个任务的格式，拒绝重复 ID、重复依赖、缺少上游和环。它按拓扑顺序串行执行，便于重现一次决定。独立分支不必等待失败分支修好。
2. **证据来自文件。** [verifyTask](../src/verify.mjs) 只读取声明范围内的文件，核对类型、文本、语法或摘要。任务里的成功声明不会变成通过依据。可选项会进入统计，只有必需项决定任务结论。
3. **区分失败、未知和未执行。** 已知不匹配是 `FAIL`，无法验证的必需条件可能产生 `INCOMPLETE`。上游未通过时，直接下游的 `report` 为空，`blockedBy` 给出上游 ID，状态为 `BLOCKED`。计划只要有一项失败就失败，全部通过才通过，其余为证据不足。
4. **恢复时重新读取。** 当前实现每次重验所有可运行节点。文件验收计划没有缓存和跨进程续跑。将来如果复用报告，至少需要绑定规则、输入、上游版本和检查器版本，并让失效状态传递到所有相关下游。

这套划分有实际代价。SHA-256 对换行也敏感，只适合要求字节完全一致的文件。变化合理时应重新复核基准。检查标题存在可用 `text-contains`，但这也可能匹配 HTML 注释。要求按钮可用就需要浏览器证据。

## 接入已有项目

以下示例在仓库根目录保存为 `check.mjs` 后可用 `node check.mjs` 运行。它复用仓库内网站样例，先检查 HTML，再检查摘要文件。

```js
import { verifyPlan } from "./src/verify-plan.mjs";

const page = {
  schemaVersion: "flowkit.verify/v1", taskId: "page",
  allowedPaths: ["dist/index.html"],
  criteria: [{ id: "title", type: "text-contains", path: "dist/index.html",
    expectedText: "Welcome to the demo" }]
};
const summary = {
  schemaVersion: "flowkit.verify/v1", taskId: "summary",
  allowedPaths: ["reports/summary.json"],
  criteria: [{ id: "format", type: "json-valid", path: "reports/summary.json" }]
};
const result = await verifyPlan(
  [{ task: page }, { task: summary, dependsOn: ["page"] }],
  { workspace: "examples/workspace", locale: "zh-CN" }
);
console.log(JSON.stringify(result, null, 2));
process.exitCode = result.status === "PASS" ? 0 : 1;
```

示例把所有未通过状态合并成退出码 1。单任务 CLI 的退出码另见[规范](SPEC.md)。依赖表示检查顺序，不能证明摘要文件确实来自这个网页。若要验证来源，需另行绑定输入输出。

实际接入时，先停止写入并固定工作区版本。验收器按项读取文件，不能保证并发写入下的原子快照。调用方需要把报告与通过检查的同一份产物一起保留，任何报错都应阻止自动交付。

## 用一个反例参与设计

运行 `node --test test/demo.test.mjs`。第一个[对照实验](../test/demo.test.mjs)在临时目录对同一个文件分别验收。只查文件存在和 JSON 语法时，等长替换会通过。加入复核摘要后，同一个文件会被拒绝。欢迎提交[另一个可能漏检的例子](https://github.com/linzi1760/flowkit-verify/issues/new?template=delivery_case.md)，特别是跨工具交接时需要保留什么证据。
