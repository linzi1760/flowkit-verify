# FlowKit

**让这次做过的工作，成为下次能用的资产。**

FlowKit 为 AI Agent 和人协作的项目保留工作过程、关键决定和成果。新任务开始时，先找出已有的模板、方法和结论，再根据这次的输入决定哪些能沿用、哪些要重做。

[English](README.md) · [架构与接入](docs/ARCHITECTURE.zh-CN.md) · [工作记录源码](src/work-ledger.mjs) · [分享重复工作案例](https://github.com/linzi1760/flowkit-verify/issues/new?template=reuse_case.md)

## 上周做过的工作，这周能用上多少？

第一次做客服周报，Agent 数了 5 条消息，报了 5 张工单。复核时发现，客户对同一张工单的追问被重复计算了。按工单 ID 去重，实际只有 **3 张**。

如果只留下最后一份周报，下一个接手的人能看到数字，却不知道为什么要这样算。

[![第一周记下按工单 ID 去重的原因。第二周沿用模板和统计口径，用新数据重算出 4 张，比上周多 1 张。](docs/demo/reuse-zh-CN.png)](docs/ARCHITECTURE.zh-CN.md)

第二周有 6 条新消息。FlowKit 找回模板和去重规则，示例程序据此算出 **4 张工单**。上周的 3 张仍然有用。它不能填进本周的数字栏，却能告诉我们本周多了 1 张。

[下载交互演示文件](docs/demo/reuse.html)，在 GitHub 文件页选择 **Download raw file**，用浏览器打开。试着把统计口径换成“按客户计数”，看看哪些工作还能保留。演示使用合成数据。

## 让两个进程接力

需要 Node.js 20 或更高版本。克隆后可离线运行，无第三方依赖，无需模型密钥。

```sh
git clone https://github.com/linzi1760/flowkit-verify.git
cd flowkit-verify
node examples/reuse/demo.mjs --zh
```

想验证换一个会话能否接上？选用一个新目录，分别运行下面两条命令。第一条结束后可以关闭终端。第二条在仓库根目录启动，从磁盘读取第一周留下的工作。

```sh
node examples/reuse/demo.mjs --store .flowkit-demo --week 1 --zh
node examples/reuse/demo.mjs --store .flowkit-demo --week 2 --zh
```

| 第一周留下的内容 | 第二周怎样使用 | 原因 |
|---|---|---|
| 周报模板 | `reuse` 沿用 | 读者和版式没变 |
| 按工单 ID 去重的规则及理由 | `reuse` 沿用 | 仍然统计工单量 |
| 3 张工单 | `refresh` 重算本周数量，保留历史值 | 消息清单变化了 |

不带 `--store` 时使用临时目录，结束后清理。加 `--json` 可查看每一步的结果、理由、输入版本和复用来源。[示例代码](examples/reuse/weekly.mjs) · [跨进程测试](test/reuse.test.mjs)

## 怎样把过程变成资产

1. **做的时候记下取舍。** `recordRun` 保存目标、尝试、结果和理由。第一次把消息数当作工单数的错误也能保留。调用方单独选出适合以后使用的成果。
2. **下次开始时先查。** `planReuse` 在同一项目里按资产名查找，比较数据和规则版本。最近一版未经核对时，不会悄悄退回更早的版本。
3. **带着出处继续做。** `readRun` 可以查阅当时的完整记录。沿用的资产通过 `reusedFrom` 指回来源，新结果随这次工作保存，旧版依然可查。

[架构设计](docs/ARCHITECTURE.zh-CN.md) · [下一步计划](docs/ROADMAP.md) · [本地存储边界](SECURITY.md)

这个公开参考实现使用可信的本地目录，按项目、资产名和显式输入匹配。项目方负责提供记录、版本和核对结论。它不会自动读取历史对话、提炼经验或训练模型。

### 原有验收工具

仓库地址和 `flowkit-verify` 命令保持不变。需要检查交付文件时，可以独立运行 [FlowKit Verify](docs/DELIVERY.zh-CN.md)。[文件验收规范](docs/SPEC.md) · [交付对照实验](examples/delivery/demo.mjs)

## 我为什么做 FlowKit

我是 [@linzi1760](https://github.com/linzi1760)。我想解决的是换了会话、工具或协作者之后，又要解释一次背景、再找一遍资料、重新踩一次坑的问题。

**你最近有哪些工作，每次都得从头解释？** 欢迎[用虚构数据描述前后两次任务](https://github.com/linzi1760/flowkit-verify/issues/new?template=reuse_case.md)。告诉我上次留下了什么、这次变了什么，以及最希望省掉哪一步。

[贡献指南](CONTRIBUTING.md) · [CI](https://github.com/linzi1760/flowkit-verify/actions/workflows/ci.yml) · [Apache-2.0](LICENSE)
