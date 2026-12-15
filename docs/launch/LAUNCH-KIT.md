# FlowKit / 项目介绍

[Project](https://github.com/linzi1760/flowkit-verify) · [中文首页](../../README.zh-CN.md) · [Architecture](../ARCHITECTURE.md) · [Contact](https://github.com/linzi1760)

## English

**I've used many language models. Even on the same task, the model I want can change as the work progresses.**

One model asks good questions, another is quick to implement a change, and a third spots what the others missed. I want to combine those strengths without repeatedly explaining the goal, moving files between chats or checking who has the latest version.

That's why I started FlowKit, a multi-agent architecture built on general-purpose language models. I want you to work with one agent, explain your goal once and make the key decisions. Behind the scenes, the design lets multiple agents choose tools and models for each step and check the result against the original request.

What I most want to keep is the method that took several tries to get right. Once it becomes a skill or workflow, you can call it again. You can reuse past work, revisit earlier decisions and carry your methods across projects, models and platforms.

File lookup starts in the current folder, then checks this project's shared folder. Other projects require an explicit request and permission.

The design covers goal clarification, agent handoffs, resource budgets, progress tracking and review. The [offline example](../../examples/reuse/method.mjs) demonstrates one method that works on two tasks and a third case where it should stop. The public repository includes the design and selected reference implementations.

[How FlowKit compares with general-purpose agents](../COMPARISON.md) · See why a price change calls for a new total while a change in billing terms can invalidate the method itself.

## 简体中文

**我用过很多大模型。哪怕做的是同一件事，到了不同阶段，我想用的模型也可能不一样。**

有的模型擅长把需求问清楚，有的擅长动手实现，还有的能发现前面漏掉的细节。我想把它们的长处用在一起，又不用总在几个窗口之间转述需求、传递文件、核对版本。

所以我开始做 FlowKit，一套基于通用大模型的多 Agent 协作架构。我希望你只需要和一个智能体打交道。你说清目标，做关键决定，背后的多个 Agent 按需选用模型和工具，交付前再按最初的要求逐项检查。

我尤其想把反复磨合才做对的那套方法留下来，变成下次可以直接调用的 Skill 或工作流。成果可以复用，经历可以复盘，做事方法可以跨项目、跨模型、跨平台延续。

每个项目都有自己的共享文件夹。默认先查当前文件夹，再查本项目的共享文件夹。跨项目取文件需要用户明确提出并具备相应权限。

整体设计覆盖需求确认、任务编排、协作交接、资源与预算管理、进度跟踪和验收纠错。[离线示例](../../examples/reuse/method.mjs)展示同一套方法如何用在两项任务里，又在什么条件下应当停用。仓库公开整体设计和部分参考实现。

[与现有通用智能体的对比](../COMPARISON.zh-CN.md) · 用一张报价表看懂，为什么改了单价只需重算，改了计费方式连方法都要换。

<details>
<summary>FlowKit Verify v0.1.0 · Historical release material / 早期验收模块发布资料</summary>


Repository: https://github.com/linzi1760/flowkit-verify

## Positioning / 项目定位

**Evidence-first verification for AI agent task deliveries.**

A small, local-first Node.js CLI that checks declared delivery artifacts and returns PASS, FAIL, or INCOMPLETE. v0.1.0 supports file existence, SHA-256, exact text, and JSON validity checks.

Do not describe v0.1.0 as a complete agent governance platform, sandbox, semantic evaluator, or autonomous agent runner.

## LinkedIn — English draft

I’ve been exploring a practical reliability question in AI agent workflows:

**When an agent says “done”, what evidence tells us the requested work was actually delivered?**

Execution status and delivery quality are not the same thing. A process can finish while a required file is missing, a required piece of text is absent, or the available evidence is insufficient.

I’ve been building **FlowKit Verify**, a small open-source Node.js CLI that checks declared delivery requirements against local files.

The v0.1.0 reference implementation supports:
- file existence checks;
- SHA-256 verification against actual file bytes;
- exact text checks;
- JSON validity checks;
- three outcomes: PASS, FAIL, and INCOMPLETE.

It is local-first, supports English and Simplified Chinese, and does not call a model API or execute arbitrary shell commands.

This is deliberately a narrow first release. It does not claim to prove semantic correctness, monitor every filesystem write, or replace an OS-level sandbox.

I’m sharing it to get practical feedback from people building AI agents and developer tools:

**Which delivery checks would you want an independent verifier to perform before accepting an agent’s “done”?**

Repository: https://github.com/linzi1760/flowkit-verify

## LinkedIn — 简体中文草稿

最近我一直在思考 AI Agent 工作流中的一个可靠性问题：

**当 Agent 说“任务完成”时，我们有什么证据能够证明用户要求的工作真的交付了？**

执行状态和交付质量并不是一回事。进程可能已经结束，但必需文件可能不存在，指定内容可能缺失，或者现有证据还不足以支持验收。

因此，我正在建设一个开源项目：**FlowKit Verify**。它是一个轻量的本地 Node.js CLI，用于根据任务中明确声明的标准检查实际文件。

v0.1.0 已实现的检查包括：
- 文件是否存在；
- 根据实际文件字节校验 SHA-256；
- 指定文本是否存在；
- JSON 格式是否有效；
- 返回 PASS、FAIL、INCOMPLETE 三种结果。

它支持英文和简体中文，在本地运行，不调用模型 API，也不执行任意 Shell 命令。

这是一个有意保持边界清晰的首发版本。它还不能证明业务语义完全正确，不能监控所有文件写入，也不能替代操作系统级沙箱。

我希望听到正在开发 AI Agent、Coding Agent 或开发者工具的朋友的意见：

**在接受 Agent 的“已完成”之前，你认为还应该独立检查哪些交付证据？**

项目地址：https://github.com/linzi1760/flowkit-verify

## Reddit — r/LLMDevs discussion draft

**Title idea:** Share a small open-source verifier for AI agent delivery evidence

I’m the project author of FlowKit Verify, a small Apache-2.0 Node.js CLI for checking declared artifacts after an AI agent finishes a task.

The first version is intentionally narrow. It checks:
- whether required files exist inside declared allowed paths;
- SHA-256 against actual file bytes;
- exact text in UTF-8 files;
- JSON validity.

It returns PASS, FAIL, or INCOMPLETE. Unsupported checks do not silently pass.

It does not run agents, execute shell commands, call model APIs, or claim to prove semantic correctness. It is not a sandbox.

I’m looking for technical feedback rather than promotion: what evidence would you want to see before accepting an agent's completion claim? Are there failure cases this kind of verifier should cover next?

Repo: https://github.com/linzi1760/flowkit-verify

Before posting, re-check the live subreddit rules and disclose that this is your own project. Do not cross-post the same message to multiple communities.

## Hacker News — write it yourself, do not paste generated text

Hacker News explicitly says not to submit generated text or AI-edited text. The following are factual notes only; write the title, submission text, and any comments yourself in your own words.

- If using Show HN, the project must be something readers can run now; link directly to the GitHub repository, not a waitlist or landing page.
- Explain the personal engineering problem: agent execution completion is not independent evidence of delivery.
- State exactly what v0.1.0 checks: file existence, SHA-256, exact text, JSON validity.
- State the limits: no semantic correctness guarantee, no full filesystem-write monitoring, no OS sandbox claim.
- Mention Node.js 20+, no signup, no model API, and no arbitrary shell execution.
- Ask for a specific kind of feedback: which evidence checks or false-pass cases should be added next.
- Be available to answer questions. Do not ask friends to upvote or comment.

Official rules:
- https://news.ycombinator.com/showhn.html
- https://news.ycombinator.com/newsguidelines.html

## Suggested posting sequence

1. LinkedIn: publish the short video natively, then add the repository link and invite technical discussion.
2. Reddit: participate in the target community first; check current rules; publish one feedback-oriented post only where allowed.
3. Hacker News: only submit after the CLI is easy to try and you have personally written the submission text. Stay available for discussion.

## Measurement

Track real usage rather than only launch impressions:
- GitHub Stars and forks;
- repository clones and release downloads;
- reproducible issues;
- external pull requests;
- integration requests;
- substantive technical discussions.

Do not buy stars, coordinate votes, spam multiple communities, or imply that planned capabilities are already implemented.

</details>
