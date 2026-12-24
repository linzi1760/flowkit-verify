# FlowKit

**Turn a hard-won solution into a skill you can use again.**

FlowKit is a multi-agent architecture built on general-purpose language models. It aims to help you manage parallel tasks and reuse what you learn on the next project.

- **Build reusable skills.** Turn a process that took several attempts into a method, skill or workflow with clear conditions and checks.
- **Track tasks across models.** See which tasks are moving, which need your input and what your answer would unblock, even when each model handles several tasks. [See six tasks in action](#six-tasks-in-parallel).
- **Reuse past work.** Organize documents, code, proposals and data by project. Surface relevant work within the current project when a task starts.
- **Share assets within a project.** Look in the current folder first, then the project's shared folder. Using another project's files requires an explicit request and permission.
- **Learn from experience.** Revisit what you did, how you did it, where you got stuck and why you made each decision. Look for patterns that can inform the next one.
- **Build a personal work system.** Keep your deliverables, experience, skills and collaboration practices as you move across projects, models and platforms.

[简体中文](README.zh-CN.md) · [Compare agents](#how-flowkit-compares-with-general-purpose-agents) · [Architecture](docs/ARCHITECTURE.md) · [Run the examples](#what-we-built) · [Contact](#contact)

## Background

I've worked with many language models. Some help me think through an idea, some are good at writing code, and others catch details I've missed.

I often use several models at once, each working on multiple tasks in separate conversations. The same model might be editing code in one window while waiting for me to approve a plan in another. I have to check each window to find out what needs my attention first.

A single task can also move between models. If I work out a design with one model and ask another to implement it, I often have to explain the project again, including what we've tried and why we made those choices.

I started FlowKit because I wanted an agent that was easier to work with and delivered more reliable results. **I set the goal and make the key decisions. The agent should divide the work, follow each task, coordinate handoffs and check the results against my request.**

What matters most to me is what happens next. If I spend three days working out a reliable method with AI, I want to use it again. That means keeping the steps that mattered, the decisions behind them and the results of our checks.

### Six tasks in parallel

Imagine choosing software for a team. Codex, Gemini and Grok each have two tasks. Two need my attention. Codex has test results for me to review. Grok wants to know whether the comparison should include tax.

**I'd answer Grok first.** Gemini needs that decision to compare annual costs. Grok can keep checking renewal terms in the meantime.

[![FlowKit task monitor. Codex, Gemini and Grok have two tasks each. The detail panel shows how a pricing decision in Grok affects the comparison in Gemini.](docs/demo/monitor-en.png)](docs/demo/monitor.html)

[**Try the task monitor**](docs/demo/monitor.html). Download the HTML from the GitHub file page and open it in a browser. The assignments and handoffs are simulated. No accounts are connected.

Select **Codex** and hand **Fix quote imports** to **Claude Code**. Codex keeps the seat test. If its old patch arrives late, it goes into the fix's history without changing the current progress.

Return to **Choose a price basis**, select **Include tax**, then **Calculate annual costs**. For eight people, Vendor 2 saves ¥480 a year. Switch to twelve and Vendor 1 saves ¥2,880. Vendor 1 has a ten-seat minimum, while Vendor 2 charges by actual headcount. **The reusable step is to check the minimum before calculating annual costs.** If the vendor switches to usage pricing, the seat rule no longer applies.

## Where work gets stuck

General-purpose agents can already keep project materials and turn successful workflows into skills. **When the next task has different requirements, which parts of that workflow still apply?**

### How FlowKit compares with general-purpose agents

**FlowKit keeps the method, the reason for each correction and the conditions for reuse together.** A new reviewer or a different model can use the same record to check what to keep and what to redo.

| Question | What existing agents offer | What you can verify in FlowKit |
| --- | --- | --- |
| Will a hard-won fix work in a new task? | [Manus](https://manus.im/features/agent-skills) can package a successful workflow as a skill. | **Test the method on another task** and keep the failure and correction. Use a counterexample to show when to stop. |
| How much of an old comparison table can I use? | [ChatGPT Projects](https://help.openai.com/en/articles/10169521-projects-in-chatgpt) lets you save answers as project sources for future chats. | **Redo only the affected work** by checking the columns, pricing rule and total separately. Trace the rule to the step that explains it. |
| Which copy of a file should a task use? | [Claude Cowork](https://support.claude.com/en/articles/14116274-organize-your-tasks-with-projects-in-claude-cowork) organizes related tasks, local folders and instructions in projects. | **Check the current folder first**, then this project's `shared/` folder. Another project requires an explicit request and permission. |
| Which task needs me first across tools? | The [Codex app](https://openai.com/index/introducing-the-codex-app/) lets you manage agents working in parallel. | **Trace a dependency across tools.** The [simulation](#six-tasks-in-parallel) shows which decision in Grok blocks Gemini and lets you hand off a single task. |
| How do agents hand off the right version? | [OpenClaw](https://docs.openclaw.ai/concepts/multi-agent) supports separate agent workspaces and sessions with shared skills. | **Check against the reviewed version** using a configured hash. Changes block dependent checks even if the file name and size stay the same. |

The product examples come from official documentation. FlowKit's [three quote tests](test/quote-reuse.test.mjs) use conditions supplied by the caller. [See the comparison, sources and reproducible checks](docs/COMPARISON.md).

<details>
<summary>Explore the collaboration problems FlowKit addresses from intake through delivery</summary>

Files live in project folders. Decisions sit in separate chats. With several agents at work, you can end up relaying instructions, checking progress and stitching the results together yourself.

| Problem | How the design addresses it |
| --- | --- |
| A new session loses the original goal. | **Clarify the goal and acceptance criteria** using prior decisions and materials. Ask only about gaps that affect the outcome. |
| A complex task has no obvious starting point. | **Plan around deliverables**, respect dependencies, prioritize ready steps and run independent ones in parallel. |
| Every step calls for another model or tool choice. | **Choose roles, skills, models, tools and channels** that meet quality and budget requirements, using existing resources first. |
| Several tasks share a template but need separate drafts. | **Share one project copy and keep local variants.** If neither the current folder nor the project share has the file, report it missing. Never search another project as a fallback. |
| People copy information between agents. | **Coordinate handoffs** so the next agent gets checked results, sources and relevant context. |
| One task needs input while the same model is busy on another. | **Track each task separately.** Keep its history when it changes models. Pausing one task leaves independent tasks running. |
| An agent reports success but the result is incomplete. | **Check each step and the final result** against the goal. Send failures back to the step that caused them. |
| You want agents to keep working while you retain control. | **Control access and actions** by limiting what agents can share. Pause work, redirect it or take over. |

</details>

## What we built

We record deliverables, task history and reusable methods separately. In the workbench prototype, diagnosis, implementation and review can each use a different skill. This repository includes five offline examples.

| Example | What it demonstrates |
| --- | --- |
| [Turn a debugging session into a reusable check](examples/reuse/method.mjs) | A late response can show a stale task list or an older document version on screen. The same check catches both errors and stops when a message stream requires merging. |
| [Track tasks across models](examples/monitor/README.md#english) · [Interactive demo](docs/demo/monitor.html) | Find the two tasks that need attention, unblock Gemini and hand one Codex task to Claude Code. Check the late reply in its history. |
| [Reuse a result and revisit a decision](docs/LEDGER.md) | A second report uses the same template and counting rule, preserves the reason for a correction and computes a fresh total. |
| [Share project files](docs/ARCHITECTURE.md#shared-project-assets) · [Interactive demo](docs/demo/project-files.html) | Two tasks use one shared folder. A local file wins a name conflict. A named external source is checked only on explicit request. |
| [Check a handoff](docs/DELIVERY.md) | A file still exists but its contents have changed. A version check blocks the step that depends on it. |

```sh
git clone https://github.com/linzi1760/flowkit-verify.git
cd flowkit-verify
node examples/reuse/method.mjs
node examples/monitor/demo.mjs
node examples/reuse/demo.mjs
node examples/project-files/demo.mjs
node examples/delivery/demo.mjs --compare
```

Requires Node.js 20 or later. No dependencies or model keys are required. In the first example, `FAIL → PASS` compares a bug with its fix, and `refresh` flags a change in the conditions for reuse. The project files example runs in a temporary directory. Download the [interactive demo](docs/demo/project-files.html) to open it locally.

## Architecture and key choices

[![FlowKit design. Track parallel tasks across models. A shared task process supports a personal system of deliverables, reusable skills, experience and collaboration practices.](docs/flowkit.svg)](docs/ARCHITECTURE.md)

- Development, writing, research and office work share **one task entry point**. Simple requests take a short path. Complex ones can involve several agents.
- The design **separates a skill from the model** chosen to use it. The skill describes the method, when it applies and how to check the result. A workflow assigns roles and handoffs. The same criteria can travel to a different model.
- **Check the active project's work before planning** to decide what still applies and what needs updating. Test lessons from repeated experience before incorporating them into a skill or workflow.

### Open-source scope

This repository contains the design and selected reference implementations. The code looks up named assets within one project, reads recorded steps and reasons, reuses reviewed content and checks files. The [project files example](examples/project-files/project-files.mjs) creates or reuses a `shared/` directory at the project root and resolves exact filenames. The host checks user intent, permissions and version suitability.

The [task monitor](examples/monitor/README.md#english) can receive progress events from a host as they arrive. The offline page replays the sample or reads a local log you choose. It never signs into model accounts or controls real tasks.

Direct connections to model sessions, semantic search within a project, automatic skill extraction, retrospective analysis across tasks, cross-platform scheduling and the complete workbench are design goals.

[Design details](docs/ARCHITECTURE.md) · [Ledger API](docs/LEDGER.md) · [Roadmap](docs/ROADMAP.md) · [Contributing](CONTRIBUTING.md) · [Apache-2.0](LICENSE)

## Contact

I'm [@linzi1760](https://github.com/linzi1760), the author of FlowKit. Use [GitHub Issues](https://github.com/linzi1760/flowkit-verify/issues) to discuss the architecture, use cases or collaboration.

**If you changed projects or AI tools tomorrow, what would you most want to take with you?** [Share a synthetic example](https://github.com/linzi1760/flowkit-verify/issues/new?template=reuse_case.md).
