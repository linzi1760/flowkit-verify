# 为什么 AI Agent 说“完成了”，不代表任务真正交付？

AI Agent 可能已经结束运行、返回成功消息，但最终仍然没有交付用户真正要求的内容。

这个差距很容易被忽略，因为很多 Agent 工作流把“执行状态”直接当成最终结果。但进程结束只能说明一次执行停止了，并不能单独证明：用户要求的产物确实存在、符合约束，或者已经达到交付标准。

FlowKit Verify 关注一个范围更小、也更容易验证的问题：

> 在接受 Agent 的完成声明之前，我们能够独立检查哪些证据？

## 1. 将执行与验收分开

Agent 负责执行任务，验收器则根据明确的任务合同检查实际产物。

```mermaid
flowchart TD
    A[用户定义目标和验收标准] --> B[AI Agent 执行任务]
    B --> C[产物写入工作区]
    C --> D[FlowKit Verify 检查声明的产物]
    D --> E{必需检查项}
    E -->|所有受支持检查均通过| F[PASS]
    E -->|至少一项必需检查失败| G[FAIL]
    E -->|证据缺失或检查不受支持| H[INCOMPLETE]
    F --> I[由人工或交付系统决定是否接受]
    G --> I
    H --> I
```

这种分离很重要。验收器不会再询问同一个 Agent“你是否做得很好”，而是直接读取本地工作区中的文件，并检查任务文件中声明的确定性条件。

任务合同本身也很重要：FlowKit Verify 检查的是收到的标准，不会自动推断用户的全部意图，也不能证明这些标准已经覆盖所有需求。

## 2. v0.1.0 实际检查什么？

首个参考实现有意只支持一组确定性检查：

| 检查类型 | 实际检查内容 |
|---|---|
| `file-exists` | 工作区及声明的允许路径范围内，是否存在普通文件。 |
| `sha256` | 实际文件字节的 SHA-256 是否与预期值一致。 |
| `text-contains` | UTF-8 文件是否包含完全一致的指定文本。 |
| `json-valid` | 文件是否为有效 UTF-8 JSON，且可以成功解析。 |

每项检查可以标记为必需或可选。整体结果分为三种：

- **PASS（通过）**：当前版本支持的所有必需检查均已执行并通过。
- **FAIL（未通过）**：至少一项必需检查失败。
- **INCOMPLETE（证据不足）**：必需证据无法完成检查，或没有定义必需检查项。

不支持的检查不会被静默判定为通过，而是返回 `INCOMPLETE`。

## 3. 一个简单示例

任务文件可以声明需要检查的路径和证据：

```json
{
  "schemaVersion": "flowkit.verify/v1",
  "taskId": "website-delivery",
  "allowedPaths": ["dist/"],
  "criteria": [
    {
      "id": "entry-file",
      "type": "file-exists",
      "path": "dist/index.html",
      "required": true
    },
    {
      "id": "required-copy",
      "type": "text-contains",
      "path": "dist/index.html",
      "expectedText": "Welcome",
      "required": true
    }
  ]
}
```

验收器检查磁盘上的实际文件，也可以输出 JSON 报告，供其他工具或人工复核。

运行仓库自带示例：

```bash
git clone https://github.com/linzi1760/flowkit-verify.git
cd flowkit-verify
node ./src/cli.mjs verify ./examples/task.zh-CN.json \
  --workspace ./examples/workspace \
  --locale zh-CN
```

如需英文输出，可以使用 `--locale en` 和英文任务示例。

## 4. 为什么第一版保持小而明确？

如果验收器自身的边界不清晰，它也很难获得信任。因此，首个版本不执行任意命令、不调用模型、不访问网络，也不引入运行时第三方依赖。

它只关注能够在本地重复执行和检查的规则，让行为更容易理解，失败情况也更容易测试。

设计原则很简单：

**完成消息是一种声明；对实际产物进行检查，才构成证据。**

## 5. 当前版本不能证明什么？

FlowKit Verify v0.1.0 是一个初始参考实现，不是完整的 Agent 治理平台。

`PASS` 仅表示任务文件中声明、且当前版本支持的必需检查已经通过。它**不能**证明：

- 交付物在业务语义上正确，或完全符合用户意图；
- Agent 没有修改声明路径之外的文件；
- 外部 Agent 声称执行过的命令确实运行过；
- 工作区受到操作系统级沙箱保护；
- 验收报告已经签名或具备防篡改能力。

运行不可信 Agent 时，仍应使用操作系统级沙箱或隔离环境。依赖验收结果之前，也应先检查任务合同是否合理。

## 6. 项目下一步

路线图列出了 Git diff 范围检查、签名证据清单、验证器适配器、浏览器证据和 Agent 集成示例等候选方向。这些属于计划，不代表已经交付。

每项能力都必须先具备真实实现、测试、安全审查和文档，才能标记为完成。

## 体验项目并挑战设计

- GitHub 仓库：[linzi1760/flowkit-verify](https://github.com/linzi1760/flowkit-verify)
- 英文文档：[README.md](../README.md)
- 技术规范：[SPEC.md](SPEC.md)
- 安全边界：[SECURITY.md](../SECURITY.md)
- 路线图：[ROADMAP.md](ROADMAP.md)

欢迎提交可复现的问题、测试案例和聚焦的代码贡献。我们最需要的反馈不是简单地“增加更多 AI 功能”，而是一个具体案例：某项完成声明应该通过还是不应该通过，以及作出判断所需要的证据。
