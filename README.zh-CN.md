# FlowKit Verify

**你复核过的文件，和 Agent 最后交付的，是同一版吗？**

FlowKit Verify 在本地检查交付文件。发现版本变化时，它会指出哪些后续检查必须暂停，哪些还可以继续。

[English](README.md) · [架构与设计取舍](docs/ARCHITECTURE.zh-CN.md) · [验收计划](examples/delivery/plan.json) · [提交案例](https://github.com/linzi1760/flowkit-verify/issues/new?template=delivery_case.md)

[![审批文件由 true 变成 null。版本核对失败，独立页面检查通过，交接检查被阻断。](docs/demo/delivery-zh-CN.png)](docs/ARCHITECTURE.zh-CN.md)

*合成案例 · 两份文件都是 18 字节的合法 JSON，都以一个 LF 换行结尾。图中只显示摘要前 12 位，程序比较完整的 SHA-256。*

## 同一个错误，为什么能通过检查？

假设你复核的是 `{"approved":true}`。交接前，另一个步骤把它改成了 `{"approved":null}`。现在，用两套规则检查这份改过的文件。

| 验收规则 | 审批文件 | 独立页面 | 交接检查 |
|---|---|---|---|
| 文件存在，JSON 能解析 | 通过 | 通过 | **通过** |
| 再核对复核时保存的摘要 | 失败 | 通过 | **暂停** |

第一套规则漏掉了变化。第二套规则发现版本不符，并沿着依赖关系暂停交接。页面检查不依赖审批文件，所以仍然可以给出结果。[查看对照测试](test/demo.test.mjs)

## 亲手复现

有 Node.js 20 或更高版本就能跑。克隆后可以离线使用，无需安装依赖或配置模型密钥。

```sh
git clone https://github.com/linzi1760/flowkit-verify.git
cd flowkit-verify
node examples/delivery/demo.mjs --compare --zh
```

```text
Scenario       approval      page          handoff       result
basic          PASS          PASS          PASS          PASS
pinned         FAIL          PASS          BLOCKED       FAIL
```

想看恢复过程？去掉 `--compare`，再看原件、等长替换、恢复原件和增加点击检查四种情形。加 `--json` 可查看每项证据。演示在临时目录运行，正常退出只代表案例运行完毕。

**只想看效果？** 打开 [交互演示文件](docs/demo/delivery.html)，选择 **Download raw file**，双击下载的 HTML 即可离线回放四种情形。

## 接入你的 Agent

将验收规则和预期摘要保存在执行者不能修改的位置。等写入停止，在固定的工作区副本上运行检查。

```sh
node src/cli.mjs verify examples/task.zh-CN.json --workspace examples/workspace --locale zh-CN --json
```

- **单个任务**可从[任务样例](examples/task.zh-CN.json)改起。支持普通文件、SHA-256、精确子串和 JSON 语法。接入 CI 时只在退出码为 `0` 时继续。[退出码和报告格式](docs/SPEC.md)
- **多个任务**可用 [verifyPlan](src/verify-plan.mjs) 声明依赖。上游未通过，下游标为 `BLOCKED`，`blockedBy` 列出直接原因。[接入示例](docs/ARCHITECTURE.zh-CN.md#接入已有项目)

### 哪些问题还需要其他证据？

摘要一致只能说明文件与基准相同。基准内容是否正确，需要复核人判断。HTML 里写着“下载”，也无法证明按钮可用。把点击行为列为必需条件时，当前版本会返回 `INCOMPLETE`，调用方需要补充浏览器证据。[安全边界](SECURITY.md)

## 我为什么做 FlowKit

我是 [@linzi1760](https://github.com/linzi1760)。在设计多 Agent 工作流时，我最在意的是交接。换一个模型、让人接手，或把成果交给下一道工序，之前的复核结论还能用吗？

我把验收条件从模型提示词里单独拿出来，写进可以重复运行的计划。这里公开了 [FlowKit 的架构设计](docs/ARCHITECTURE.zh-CN.md)和交付验收代码。单任务 CLI 已随 v0.1.0 发布，依赖验收与演示可在当前源码中运行。完整控制台、模型调度和自动返工不在这个仓库内。

**你遇到过哪种能通过检查、却不该交付的结果？** [用合成数据提交一个例子](https://github.com/linzi1760/flowkit-verify/issues/new?template=delivery_case.md)，写下漏掉的错误和应该暂停的下一步。尤其欢迎一起验证编码 Agent 接入与失败恢复。

[设计文章](docs/为什么Agent说完成不等于真正交付.md) · [路线图](docs/ROADMAP.md) · [贡献指南](CONTRIBUTING.md) · [CI](https://github.com/linzi1760/flowkit-verify/actions/workflows/ci.yml) · [Apache-2.0](LICENSE)
