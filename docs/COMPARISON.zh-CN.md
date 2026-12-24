# 已经在用通用智能体，为什么还需要 FlowKit？

[中文首页](../README.zh-CN.md) · [English](COMPARISON.md) · [整体架构](ARCHITECTURE.zh-CN.md)

**上次和 AI 磨合了三天，换一批数据，哪些步骤还值得照做？** FlowKit 把验证过的做法、当时的依据和适用条件放在一起。再次使用时，你能查到为什么采用它，也能看出这次要重做哪部分。

## 什么时候值得引入 FlowKit

- 做一次研究、生成一份文件，或在同一个项目里延续上下文，可以先用现有智能体的项目和技能功能。
- 多次使用同一套方法，输入、规则和交付版本却经常变动时，FlowKit 的工作记录能帮你把**沿用、重算和重新核对**分开处理。
- 几个模型各自处理多项任务时，可以用[监控示例](../examples/monitor/README.md#简体中文)找出等你确认的任务，看看它影响哪些工作。命令行能逐条接收外部程序发来的进展，连接模型平台还需要相应的适配和权限。
- 希望换模型或工具后仍能检查过去的判断时，可以直接查看本地 JSON 记录，或用 Node.js 重跑示例。接入其他平台还需要相应的适配和权限。

## 现有产品已经做到了什么

我们在 2026 年 12 月 15 日查阅了前四款产品的官方资料，12 月 24 日补充了 Codex 的对照。功能开放情况可能随套餐、设置和版本变化。产品栏只列相关能力，未列出的功能不作判断。FlowKit 是一套可接入智能体的开源架构。我们运行了仓库里的示例，未对这些产品做同题实测或性能排名。

| 参照产品 | 官方说明的能力 | FlowKit 在同类工作中关注的问题 |
| --- | --- | --- |
| Manus | 能把[已有任务整理为 Skill](https://manus.im/features/agent-skills)，按项目维护[专用技能库](https://manus.im/blog/manus-project-skills)，还可以[建议更新项目文件和指令，经批准后应用](https://manus.im/blog/manus-projects-self-updating) | **方法经得起另一个任务和一个反例吗？** [排查示例](../examples/reuse/method.mjs)用同一套检查发现切换工作台和保存文档时的旧数据覆盖问题，遇到需要合并消息的场景就停用 |
| ChatGPT | [项目](https://help.openai.com/en/articles/10169521-projects-in-chatgpt)能保留文件、会话和可复用的回答。符合条件的工作区还可以[创建和共享技能](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) | **这次只改了单价，需要重做整份分析吗？** [工作记录](LEDGER.zh-CN.md)为不同成果分别保存依赖、核对状态和来源，允许保留表头与计费规则，单独重算金额 |
| Claude Cowork | [项目](https://support.claude.com/en/articles/14116274-organize-your-tasks-with-projects-in-claude-cowork)能使用本地文件夹、项目指令和记忆，也支持[并行分工](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork)。Claude 的[技能](https://support.claude.com/en/articles/12512176-what-are-skills)可包含指令、脚本和资源 | **两个任务使用同名文件时，究竟选了哪一份？** [文件示例](ARCHITECTURE.zh-CN.md#项目级共享资产管理)返回项目、来源和相对路径。只有明确指定并获授权时才查其他项目 |
| OpenClaw | 支持[多 Agent 路由](https://docs.openclaw.ai/concepts/multi-agent)、各自的工作区和会话，可同时使用工作区内的技能与[共享技能](https://docs.openclaw.ai/tools/skills) | **换执行者后如何判断输入还有效？** [交付检查](DELIVERY.zh-CN.md)把审核过的文件摘要和依赖关系写入检查计划，文件变化时标记受影响的步骤 |
| Codex | [Codex 应用](https://openai.com/index/introducing-the-codex-app/)支持管理多个智能体并行工作 | **同一个项目分散在几个工具里，先回哪一条？** [任务监控示例](../examples/monitor/README.md#简体中文)模拟 Grok 等你确认、Gemini 等这一决定才能继续的场景。将一项修复转交给 Claude Code 后，Codex 的另一项任务仍保留原进度 |

## 同一个采购任务，改两次条件

假设团队有 8 人，软件每席每月 100 元，最低购买 10 席。第一次按实际人数算，得到 9,600 元。核对报价后发现了最低购买量，年费应为 **10 × 100 × 12 = 12,000 元**。最值得保留的经验是先查最低购买量，再计算年费。

用两种新报价分别对照第一次的记录，团队人数和报告格式保持不变。

| 新任务 | 比较表头 | 按席位核价的方法 | 上次的金额 | 本次处理 |
| --- | --- | --- | --- | --- |
| 原报价再次核对 | 沿用 | 沿用 | 沿用 | 查到 12,000 元及修正原因，仍能回看被否决的 9,600 元 |
| 只把每席单价降到 90 元 | 沿用 | 沿用 | 重算 | 示例使用原方法得出 **10,800 元**，变更项是单价 |
| 改为按调用次数计费 | 沿用 | 停用 | 停用 | 等待新的计费规则与用量，避免凭旧公式报出金额 |

[这三项测试](../test/quote-reuse.test.mjs)可在仓库根目录运行。需要 Node.js 20 或更高版本，无需联网或配置模型密钥。

```sh
node --test test/quote-reuse.test.mjs
```

**判断依据来自哪里？** 示例程序提供报价字段、计费方式和核对结果。[工作记录模块](../src/work-ledger.mjs)按项目与资产标识查找最近记录，逐项比较已声明的输入。已核对且输入一致时返回 `reuse` 和内容。输入变化时返回 `refresh` 与变更字段，旧内容不会作为本次结果返回。最新版本未核对时返回 `unverified`，不会悄悄退回更早的版本。

**哪些内容还需要人或接入程序判断？** 资料里的条件如果没有被提取并登记，系统无法仅凭文件名发现变化。测试使用虚构报价，由调用方选定方法和执行计算。自动从对话提炼 Skill、跨任务总结规律与完整的跨平台调度仍是[设计目标](ROADMAP.md)。

## 用自己的任务判断是否有用

拿两次相似的工作，在相同输入、权限和工具条件下，分别记录哪些步骤需要人工重讲、哪些结果能直接沿用。再改掉一个关键条件，看旧结论是否还会被照搬。最后换一个人接手，让对方找出当时改动的依据。

如果已有工具能稳定满足这些要求，可以沿用当前流程。如果其中一步反复需要人工补救，欢迎[用虚构数据分享前后两次任务](https://github.com/linzi1760/flowkit-verify/issues/new?template=reuse_case.md)。
