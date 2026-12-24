# FlowKit architecture

[Home](../README.md) · [简体中文](ARCHITECTURE.zh-CN.md) · [Agent comparison](COMPARISON.md) · [Runnable example](../examples/reuse/method.mjs) · [Ledger API](LEDGER.md)

FlowKit organizes language models, agents, skills and tools around a user's goal. **How will this task reach delivery? What will the next task be able to use?**

![FlowKit design. Each task contributes deliverables, methods and experience to a personal system that can span projects, models and platforms.](flowkit.svg)

This page describes the full design. The last section identifies what you can run in this repository.

## What you keep from the work

### Reuse past work

Start with relevant documents, code, proposals, data and versions in the active task folder. Check the same project's shared folder for missing material. For each candidate, check which task produced it, what evidence it relied on and which conditions have changed.

Consider a software purchase. The headings, formulas and prices in an old comparison table have different lifetimes. The headings may still fit. The formulas depend on the billing model. Expired quotes can serve as a historical comparison. An old project can save work even when only one part applies.

### Shared project assets

Each project has one `shared/` folder at its root for authorized tasks and agents. Put common templates, terminology, data definitions and approved plans here. Keep each task's inputs, drafts and temporary outputs in its own working folder. Share files deliberately.

```text
A/
├── analysis/quote.csv    The analysis task's own quote
├── review/               The review task's working folder
└── shared/quote.csv      Project A's shared quote
B/
└── shared/
    ├── quote.csv         A different quote with the same name
    └── template.md       Project B's template
```

**The default lookup checks two places.** Start in the current task's folder. If the file is missing there, try `shared/` at the root of the same project. If both miss, report the missing file. Other task folders and other projects stay out of this search.

**A named source applies to one call.** A user may ask for the current project's shared copy or explicitly request a file from another authorized project. Clarify an ambiguous source. If the requested file is missing or inaccessible, report that outcome without substituting another file.

| Request | Selected source |
| --- | --- |
| “Use the quote” in analysis | `A/analysis/quote.csv`, even when a newer shared version exists |
| “Use the quote” in review | The current folder has no copy, so use `A/shared/quote.csv` |
| “Use the project's shared quote” in analysis | Go directly to `A/shared/quote.csv` |
| “Find the template” in review | Stop after both locations in A miss |
| “Use the template shared by project B” | Select `B/shared/template.md` only if B is authorized |

Using a method on another project and reading its source files are separate decisions. Reusing a purchasing checklist need not expose prior quotes. A shared file still needs permission before it can be sent elsewhere.

#### Run the example

Run `node examples/project-files/demo.mjs` from the repository root or download the [offline interactive demo](demo/project-files.html). The command creates two temporary projects and cleans them up afterward. The interactive demo uses simulated selections and never opens your project folders.

The host supplies authorized project roots and the active folder for the task. In this snippet, `rootA` and `rootB` are trusted absolute paths to existing projects.

```js
import { openProjectFiles } from "./examples/project-files/project-files.mjs";

const projects = new Map([["A", rootA], ["B", rootB]]);
const files = await openProjectFiles({ projects, project: "A", current: "analysis" });

await files.find("quote.csv");                       // Prefer the current folder
await files.find("quote.csv", { sharedFrom: "A" });  // Specifically request A's shared copy
await files.find("template.md", { sharedFrom: "B" }); // Explicit, authorized request for B
```

The [reference code](../examples/project-files/project-files.mjs) creates or reuses `shared/` when a task is bound. Supply an existing project-relative folder as `current` (`.` for the root). Lookup takes a single filename and returns the project, source and relative path, or `null` for a miss. Unknown project IDs, invalid paths and unexpected file types raise errors. Lookup returns no file contents and never copies, uploads or overwrites a file.

Use trusted, non-overlapping project directories. The host checks user intent and permissions and supplies `sharedFrom` only for an explicit request. Check the file's version and relevance before reading it. Folder selection does not enforce OS access controls or isolation.

### Build reusable skills

**The method that produced a deliverable can become something another agent can run.** Find the step that changed the outcome. Record its inputs, conditions, actions, exceptions and checks. Then test it on another task.

- A **method** captures the approach. For example, fix the team size and billing period before comparing costs.
- A **skill** gives an agent the instructions for a specific operation. Check for a minimum purchase and flag missing evidence for review.
- A **workflow** orders and assigns those operations. Collect quotes, normalize prices, then have another agent check exceptions.

A method needs clear conditions and a review before reuse. Failed attempts can stay in the history as evidence for later analysis.

### Learn from experience

| Scope | Questions to answer | How it informs future work |
| --- | --- | --- |
| One task | What happened? What failed, and what prompted a change of direction? | Reconstruct the decision and its constraints so another person or agent can pick up the task. |
| A week or month | Which projects progressed? What was delivered? What is blocked? | Review actual results and identify recurring obstacles. |
| Several projects | What repeatedly caused rework? Which methods held up in a different setting? | Propose a change, observe the next outcome and decide whether to revise the workflow. |

Keep confirmed decisions, model suggestions and observed results distinct. Make gaps in the records visible. If several purchases required a follow-up question about minimum seats, try adding it to the initial request and see whether it reduces back-and-forth.

### Build a personal work system

Deliverables, skills, experience and collaboration practices become a system you can take with you. At each transition, decide what travels and what needs a fresh check.

| Change | What can travel | What to check again |
| --- | --- | --- |
| New project | Independently documented methods, roles and review checks | Current facts and criteria. Using another project's files requires an explicit request and access. |
| New model | Goal, roles, skills, workflow and review evidence | Whether this model can handle the step given quality, cost and tool requirements |
| New platform | Authorized outputs, progress, methods and handoff notes | Available material, permitted operations and the point at which work can resume |

When moving from a research platform to an office tool, a writing agent could receive a reviewed comparison table and its calculation rules. Restricted source quotes stay with the original project. Another project can use the same approach with its own prices and permissions.

## Testing whether a method transfers

Switch workspaces quickly and the previous list sometimes appears. Clicking faster is a poor way to reproduce the problem. Hold the first request until the newer list is visible, and you control the order in which the two results arrive.

1. **Keep both outcomes.** Record the actions that exposed the failure, the check after the fix and the actual result of each attempt.
2. **Identify what travels.** Drop the names of the workspaces. Keep three actions — hold the read, show the new state, release the read. Write down the condition that only the latest state should be visible.
3. **Test another task.** Start a read before saving a new document version. Release the earlier read after the save. The same check should expose a faulty implementation and pass on a corrected one.
4. **Find a counterexample.** A conversation needs to merge incoming messages. An older message may be important. Applying a latest-only rule here could hide it.

The [runnable example](../examples/reuse/method.mjs) simulates these steps locally. The caller selects and reviews the sequence. The ledger stores it with its source. The example then retrieves the actions and runs them with fresh inputs. No model infers a skill from a chat in this example.

The same principle applies to research. When sources disagree, check publication dates, scope and definitions before comparing figures. A new report can use the same sequence of checks and draw its own conclusions from fresh sources.

## How the system handles a task

| Stage | Responsibility | What moves forward |
| --- | --- | --- |
| Intake | Register a new request or resume authorized work. Development, writing, research and office tasks share a registry. | Task identity, sources and state |
| Goal definition | Look in the current folder first. Consult relevant decisions, methods and work products. Ask only about gaps that affect the outcome. | Versioned goal, authorized scope and acceptance criteria |
| Planning | Handle simple requests directly. Break complex goals into deliverables with dependencies and opportunities for parallel work. | Inputs, owners, outputs and checks per step |
| Scheduling and execution | Select roles, skills, models, tools and channels. Use existing sessions, local projects or collaboration tools as appropriate. | Actions, artifacts, status and observed usage |
| Review and delivery | Check outputs before handoff. Return defects to their owners, revise a flawed plan and check the overall result against the goal. | Deliverables, evidence, limits and unfinished work |
| Review for reuse | Separate project facts from methods. Try candidate methods on another task and on a counterexample. | Reusable assets with conditions, versions, sources and review results |

### Why model selection is a separate decision

In a bug fix, the investigator needs to reproduce the failure, the implementer needs bounded access to change code, and the reviewer needs independent evidence. Each step involves five choices.

| Role | Skill | Model | Tool | Channel |
| --- | --- | --- | --- | --- |
| Who owns the result? | Which method fits? | Which model meets the quality bar? | What operations are allowed? | Where do we send inputs and receive results? |

This separation lets an effective check survive a change of model or tool. One agent can complete a simple task. When multiple agents collaborate, each receives the materials needed for its step.

### Tracking tasks across models

**Each task has its own progress.** One model may work on several tasks in separate sessions. One task may also pass through several models. The overview keeps one row per task with its handoff history. A busy model tells you little about which of its tasks needs attention.

The [offline example](../examples/monitor/README.md#english) simulates a software selection project. Codex, Gemini and Grok each have two tasks. The names illustrate assignments. No provider accounts are connected.

| Task | Current tool | Status | Last confirmed progress | Next step |
| --- | --- | --- | --- | --- |
| Choose a price basis | Grok | **Needs input** | 10:08 Found prices with and without tax | Choose a basis |
| Compare annual costs | Gemini | Blocked | 10:10 Received both quotes | Wait for the tax decision |
| Fix quote imports | Codex | In progress | 10:14 Reproduced the error and started editing | Rerun tests after the fix |
| Test the seat minimum | Codex | **Needs review** | 10:09 Tested teams of eight and twelve | Check the billed seat counts |
| Check renewal terms | Grok | In progress | 10:11 Comparing both clauses | Check for automatic renewal |
| Summarize the meeting | Gemini | Complete | 10:12 Attendees checked the notes | Look up the agreed team sizes |

Try three views of the same work in the [task monitor](demo/monitor.html).

- **Find what needs you.** Choose **Needs attention** to see a question from Grok and test results from Codex. Select **All states** to return to the queue.
- **Trace the dependency.** Choose **Include tax**. The Gemini comparison moves to **Ready**. Select **Calculate annual costs** for a result awaiting review. Vendor 2 costs less for eight people. Vendor 1 costs less for twelve. Usage pricing rules out the seat formula.
- **Follow a single handoff.** Select Codex, then hand **Fix quote imports** to Claude Code. The seat test stays with Codex. A late Codex patch appears in the history of the same task. The queue keeps a single row for the fix.

The [monitor](../examples/monitor/monitor.mjs) accepts observations for one project. Each task keeps a stable ID. A retry or handoff starts a higher run number, and sequence numbers order updates within each run. Late events stay in history. If the host reports a missed observation, the page distinguishes the latest check from the last progress.

The design extends these principles to a workbench connected to model providers.

- **Keep simultaneous runs separate.** Associate each update with its task and current run. A late reply from a previous model stays in the history without replacing newer progress.
- **Show the last confirmed progress.** Track when the task was last checked separately from when it last advanced. If updates stop, show that status needs confirmation alongside the last reliable observation.
- **Control one task at a time.** Pause, redirect or take over the selected task. Dependent steps show why they are waiting, while independent tasks continue.
- **History and authorization.** Finding old work helps reconstruct context. Only delegated tasks may proceed. Paused tasks stay paused.
- **Execution, acceptance and reuse.** A response tells us a call returned. Acceptance depends on checking the artifact against the goal. Reuse requires a further decision about whether the method fits new conditions.
- **Scope of changes.** When a goal, source version or rule changes, review affected steps. Preserve the original evidence and decisions for later review.

## Implementation scope

| Runnable component | What it demonstrates | What the caller supplies |
| --- | --- | --- |
| [Method reuse](../examples/reuse/method.mjs) · [Test](../test/method.test.mjs) | Keep an action sequence, replay it on another task and stop when a condition changes. | Action selection, review, execution logic and checks |
| [Cross-model task monitor](../examples/monitor/README.md#english) · [Test](../test/monitor.test.mjs) | Read progress events, track dependencies and handoffs, and retain progress across missed updates. Inspect a local snapshot offline. | Provider integration, authorization, observations, execution and acceptance decisions |
| [Project files](../examples/project-files/project-files.mjs) · [Test](../test/project-files.test.mjs) | Create a single project share, prefer local files and honor a specific source. | Bind the task's folder and project. Verify explicit requests and permission for external sources. |
| [Work ledger](../src/work-ledger.mjs) · [Integration guide](LEDGER.md) | Save steps and reasons, match named assets and explicit inputs within one project, and retain provenance. | Task history, dependency versions and verification decisions |
| [Delivery verification](DELIVERY.md) · [Specification](SPEC.md) | Check declared files and block dependent steps when required checks do not pass. | Acceptance criteria and business judgment |

```sh
node examples/reuse/method.mjs
node examples/monitor/demo.mjs
node examples/reuse/demo.mjs
node examples/project-files/demo.mjs
node examples/delivery/demo.mjs --compare
```

Use the ledger in a trusted local directory with one writer at a time. Semantic search within a project, automatic skill extraction, analysis of patterns across tasks, cross-platform transfer, direct connections to model sessions and full multi-agent scheduling are design goals. Reusing a method with an existing model requires no new foundation model training.

[Roadmap](ROADMAP.md) · [Data boundaries](../SECURITY.md) · [Contact](../README.md#contact)
