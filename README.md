# FlowKit

**Turn a hard-won solution into a skill you can use again.**

FlowKit is a multi-agent application architecture built on general-purpose language models. It gives agents a way to reuse tested methods and prior work, and gives people a way to follow progress and trace decisions across sessions.

[简体中文](README.zh-CN.md) · [Architecture](docs/ARCHITECTURE.md) · [Example code](examples/reuse/method.mjs) · [Contact](#contact)

## Background

When I work with AI, it often takes several attempts to get something right. I come away with a document, a patch or a spreadsheet. What helps on the next project is often the correction we made along the way.

I want to give an agent a new goal and have it start with the methods we've tested together, then check what has changed.

## Where work gets lost

| What happens today | What would help next time |
| --- | --- |
| A new session needs the same coaching. | A callable skill or workflow with steps, checks and conditions for use |
| An old deliverable looks useful, but parts are out of date. | Separate sources, templates, rules and results, each with its own dependencies |
| People relay progress between agents and chase unfinished tasks. | One view of ownership, dependencies, blockers and next steps |
| A conclusion survives but the reason for it disappears. | A record of the evidence, failed attempts and decisions behind it |

## What we've built

We keep attempts and their rationale alongside the deliverable so a later task can use the reviewed method independently. In the workbench prototype, diagnosis, implementation and review can each use a different skill. When a check fails, the reviewer records the step, the evidence, an owner and a way to check the fix.

**How does one method carry over to a different task?** Two regression checks from FlowKit illustrate the idea.

- **Switch workspaces.** A delayed task list from the previous workspace could replace the current list.
- **Save a document.** An earlier read could arrive after the save and put the old version back on screen.

The same method catches both problems. **Hold the old response, complete the new action, release the old response and check that the view stays current.** Once those steps and their conditions are recorded, the second task can run the check against both a broken implementation and its fix.

The [offline example](examples/reuse/method.mjs) simulates both cases. It also shows where the method stops applying. A conversation that must keep every message needs a different rule.

```sh
git clone https://github.com/linzi1760/flowkit-verify.git
cd flowkit-verify
node examples/reuse/method.mjs
```

Requires Node.js 20 or later. No dependencies or model keys are required. Each `FAIL → PASS` compares the bug with its fix. The final `refresh` means the method needs review under a new condition.

## Architecture and key choices

[![FlowKit design. Start with a goal, look up prior methods, plan and run the work, check the result and bring reviewed methods into the next task.](docs/flowkit.svg)](docs/ARCHITECTURE.md)

- **Organize around a goal.** Development, writing, research and office work share a task model. Simple requests take a short path. Dependencies shape more complex work, with key decisions left to the user.
- **Separate the method from the model.** A skill describes how to do something. A workflow orders the steps and handoffs. Each step can use a different model, tool and channel within quality, permission and cost constraints.
- **Bring experience into planning.** Each task starts by checking for useful methods and deliverables. Progress, exceptions and review evidence inform the next decision to reuse them.

### Open-source scope

This repository contains the architecture design and selected reference implementations. The [work ledger](docs/LEDGER.md) and [file verification tools](docs/DELIVERY.md) run locally. In the example, the caller selects and reviews the method. Automatic skill extraction from conversations, cross-platform scheduling and global monitoring are parts of the design. The full workbench is outside this release.

[Design details](docs/ARCHITECTURE.md) · [Asset reuse demo](docs/LEDGER.md) · [Roadmap](docs/ROADMAP.md) · [Contributing](CONTRIBUTING.md) · [Apache-2.0](LICENSE)

## Contact

I'm [@linzi1760](https://github.com/linzi1760), the author of FlowKit. Use [GitHub Issues](https://github.com/linzi1760/flowkit-verify/issues) to discuss the architecture, use cases or collaboration.

**Which step did you have to teach an agent several times before it got it right?** [Share an example with synthetic data](https://github.com/linzi1760/flowkit-verify/issues/new?template=reuse_case.md).
