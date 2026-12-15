# 第二次做周报，哪些工作可以直接沿用？

[首页](../README.zh-CN.md) · [整体架构](ARCHITECTURE.zh-CN.md) · [English](LEDGER.md) · [工作记录源码](../src/work-ledger.mjs) · [两周示例](../examples/reuse/demo.mjs)

第一周，客服收到 5 条消息，涉及 3 张工单。第二周又收到 6 条消息。**模板和统计口径可以沿用，工单数要重算。** 本周共 4 张工单，比上周多 1 张。

[![两周复用同一套统计方法，分别计算各自的工单数。](demo/reuse-zh-CN.png)](demo/reuse.html)

[下载交互示例](demo/reuse.html)后用浏览器打开。切换到按客户统计，观察哪些结果需要重做。

在仓库根目录运行 `node examples/reuse/demo.mjs --zh`，用合成数据跑完两周。默认退出时会清理临时记录。要看第二次任务怎样读取第一次的成果，选一个新的空目录，分两次运行。

```sh
node examples/reuse/demo.mjs --store .flowkit-demo --week 1 --zh
node examples/reuse/demo.mjs --store .flowkit-demo --week 2 --zh
```

这里演示同一项目内按资产标识和版本复用工作记录。文件查找另见[项目级共享资产管理](ARCHITECTURE.zh-CN.md#项目级共享资产管理)，默认先查当前文件夹，再查本项目的 `shared/`。

## 第一周，留下过程、决定和成果

| 要留下什么 | 周报中的例子 | 保存位置 |
|---|---|---|
| 过程 | 核对 5 条消息，发现同一张工单可能有多条回复 | `steps` 按顺序记录动作 `action` 和结果 `outcome` |
| 决定 | 统计工单量时按工单 ID 去重，因为回复次数不能代表工单数量 | 步骤的 `reason` 解释取舍，选定的口径可单独保存 |
| 成果 | 周报模板、统计口径和本周工单数各自保存，下次可分别判断 | `assets` 中的每一项带有标识 `key`、正文 `content`、依赖 `inputs` 和指向来源步骤的下标 `step` |

调用方用 `recordRun(root, run)` 写入目标、步骤和成果，并明确标记哪些成果经过核对（`verified`）。记录可以保留走过的弯路，只有适合下次使用的内容才需要整理成资产。

## 第二周，让旧成果参与新工作

```mermaid
flowchart LR
  A["第一周的工作记录"] --> B["按工单 ID 去重"]
  A --> C["上周 3 张"]
  A --> T["周报模板"]
  B -->|"沿用口径"| E["本周 4 张"]
  D["本周 6 条消息"] -->|"重新统计"| E
  T -->|"沿用格式"| F["周报 · 较上周多 1 张"]
  C -->|"历史对照"| F
  E --> F
```

1. **列出需要的成果。** `planReuse(root, { project, needs })` 按项目和资产标识查最近一次保存该项的记录。[示例](../examples/reuse/weekly.mjs)为每项资产分别约定 `inputs`。模板取决于读者，规则取决于口径版本，工单数同时取决于口径版本和消息列表的 SHA-256 摘要。
2. **逐项判断。** 已核对且依赖完全相同，返回 `reuse` 和正文。数据版本变化，工单数标记为 `refresh`，调用方根据 `changed` 重算。没有记录时返回 `missing`。最近一版未经核对时返回 `unverified`，不会跳过它去找更早的已核对版本。只有 `reuse` 返回正文。
3. **把比较和复用分开。** 用 `readRun(root, { project, runId })` 查第一周的记录。确认工单数经过核对且两周口径一致，再把 3 用作上周基数。保存第二周记录时，模板和规则用 `reusedFrom` 指向 `week-1`。写入时会检查来源是否为该项最新记录、已经核对且内容与依赖一致。本周重算的 4 是新成果。

**使用条件。** 记录目录应当可信、本地存放，同一时间只由一个写入者维护。项目负责提供步骤、核对结论和版本标记。若原始数据发生变化但输入标记没更新，系统无法识别这次变化。

## 接入已有项目

换一个研究任务。第一次比较资料时，团队发现两份文件采用了不同年份的规定，决定给对照表增加日期列。下一次可以直接采用这个表头，并且查到增加这一列的原因。将下列示例保存到仓库根目录的 `check.mjs`，执行 `node check.mjs`。

```js
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { recordRun, planReuse, readRun } from "./src/work-ledger.mjs";

const root = await mkdtemp(join(tmpdir(), "flowkit-notes-"));
const project = "research";
const need = { key: "comparison-columns", inputs: { audience: "editors" } };
try {
  await recordRun(root, {
    project, runId: "first-review", goal: "Compare two sources",
    steps: [{
      action: "Add a publication date column",
      outcome: "Both sources can be placed in time",
      reason: "An older source described a superseded rule."
    }],
    assets: [{ ...need, content: "Source | Date | Claim", step: 0, verified: true }]
  });
  const [columns] = await planReuse(root, { project, needs: [need] });
  if (columns.status !== "reuse") throw new Error("Review the columns first.");
  const prior = await readRun(root, { project, runId: columns.sourceRun });
  console.log(JSON.stringify({ columns: columns.content, why: columns.step.reason, goal: prior.goal }));
} finally {
  await rm(root, { recursive: true, force: true });
}
```

示例使用临时目录。实际接入时，使用支持硬链接的可信本地目录长期保存记录。每条记录写入后，接口不允许用重复的任务 ID 覆盖。记录本身是可读取、可修改的 JSON，不具备防篡改保证。请把敏感信息留在项目授权范围内。当前每次查询会重新读取整个项目的记录，适合小规模试用。

## 文件交付时再验收

有些任务还需要独立确认文件版本和交付依赖。[FlowKit Verify](DELIVERY.zh-CN.md) 提供单任务检查与依赖图验收。文件检查可以支持调用方作出核对决定，但不能替你判断统计口径或资料结论是否正确。
