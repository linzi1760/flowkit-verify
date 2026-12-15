# FlowKit architecture

[Home](../README.md) · [简体中文](ARCHITECTURE.zh-CN.md) · [Runnable example](../examples/reuse/method.mjs) · [Ledger API](LEDGER.md)

FlowKit brings general-purpose language models, agents, skills and tools together around a user goal. **The test of a reusable capability is whether a different task can run the method and check the result.**

![FlowKit design. The top row follows a task to delivery. Read the bottom row right to left to see how a tested method enters the next plan.](flowkit.svg)

This page describes the full design. The last section identifies what you can run in this repository.

## Three things a task can leave behind

| What survives | What it answers | Example from a stale view |
| --- | --- | --- |
| Deliverable | What can I use directly? | A patch, a regression test and its results |
| History | Why did we do it this way? | The view worked when requests completed in order. Delaying the first response reproduced the defect. |
| Capability | Which step can another agent perform on a new task? | Replay two operations in a controlled order and check that a view meant to show the latest state never rolls back. |

A **skill** describes when to use a method, how to perform it and how to check the outcome. A **workflow** assigns steps, orders them and defines handoffs. Different models can participate in the same method, subject to the tools and permissions available to them.

### From one correction to a reusable check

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
| Goal definition | Consult prior decisions, methods and work products. Ask only about gaps that affect the outcome. | Versioned goal, authorized scope and acceptance criteria |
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

### Oversight throughout the task

- **Progress and control.** The task view shows dependencies, the last material change, blockers and conditions for resuming. The user can pause, redirect or take over.
- **History and authorization.** Finding old work helps reconstruct context. Only delegated tasks may proceed. Paused tasks stay paused.
- **Execution, acceptance and reuse.** A response tells us a call returned. Acceptance depends on checking the artifact against the goal. Reuse requires a further decision about whether the method fits new conditions.
- **Scope of changes.** When a goal, source version or rule changes, review affected steps. Preserve the original evidence and decisions for later review.

## Implementation scope

| Runnable component | What it demonstrates | What the caller supplies |
| --- | --- | --- |
| [Method reuse](../examples/reuse/method.mjs) · [Test](../test/method.test.mjs) | Keep an action sequence, replay it on another task and stop when a condition changes. | Action selection, review, execution logic and checks |
| [Work ledger](../src/work-ledger.mjs) · [Integration guide](LEDGER.md) | Save steps and reasons, match named assets and explicit inputs within one project, and retain provenance. | Task history, dependency versions and verification decisions |
| [Delivery verification](DELIVERY.md) · [Specification](SPEC.md) | Check declared files and block dependent steps when required checks do not pass. | Acceptance criteria and business judgment |

```sh
node examples/reuse/method.mjs
node examples/reuse/demo.mjs
node examples/delivery/demo.mjs --compare
```

Use the ledger in a trusted local directory with one writer at a time. Cross-project recommendations, automatic skill creation and publication, and the full multi-agent scheduler and monitoring UI are design goals. Reusing a method with an existing model requires no new foundation model training.

[Roadmap](ROADMAP.md) · [Data boundaries](../SECURITY.md) · [Contact](../README.md#contact)
