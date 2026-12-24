# When does FlowKit add value to a general-purpose agent?

[Home](../README.md) · [简体中文](COMPARISON.zh-CN.md) · [Architecture](ARCHITECTURE.md)

**You spent three days getting a task right with AI. New data arrives. Which steps still hold?** FlowKit keeps a reviewed method with its rationale and the conditions it depends on. On the next task you can see why the method was chosen and which parts of the work need another look.

## When to use it

- For a one-off research task, a file or ongoing context in a project, start with the features in the agent you already use.
- When inputs, rules or deliverable versions change between runs, FlowKit's ledger helps you decide **what to keep, what to recalculate and what to review**.
- When several models each handle multiple tasks, the [monitor example](../examples/monitor/README.md#english) shows which decision would unblock another task. The CLI accepts host events as they arrive. Direct connections to providers require adapters and permission.
- If you change tools, you can still inspect the local JSON records and rerun the examples with Node.js. Connecting a different platform requires an adapter and appropriate permissions.

## What existing products offer

We checked the first four products’ documentation on December 15, 2026 and added the Codex comparison on December 24. Availability can vary by plan, settings and version. The table lists selected capabilities and makes no assumptions about omitted features. FlowKit is an open-source architecture for working with agents. We ran its local examples. We did not run these products on identical tasks or rank their performance.

| Product | Documented capabilities | What the FlowKit examples let you check |
| --- | --- | --- |
| Manus | Turn a [completed workflow into a skill](https://manus.im/features/agent-skills), curate [project skills](https://manus.im/blog/manus-project-skills) and [approve proposed changes to project files and instructions](https://manus.im/blog/manus-projects-self-updating). | **Does the method transfer, and where does it fail?** One [regression check](../examples/reuse/method.mjs) catches stale data overwriting new content both when switching workspaces and when saving a document. A message stream that needs merging shows its limit. |
| ChatGPT | [Projects](https://help.openai.com/en/articles/10169521-projects-in-chatgpt) organize files, chats and saved answers. Eligible workspaces can also [create and share skills](https://help.openai.com/en/articles/20001066-skills-in-chatgpt). | **Does a new price require a new analysis?** The [ledger](LEDGER.md) keeps dependencies, review status and provenance by item. Keep the columns and billing rule while recalculating only the total. |
| Claude Cowork | [Projects](https://support.claude.com/en/articles/14116274-organize-your-tasks-with-projects-in-claude-cowork) use local folders, instructions and memory. Cowork supports [parallel work](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork). [Claude skills](https://support.claude.com/en/articles/12512176-what-are-skills) can bundle instructions, scripts and resources. | **Which file did the task select?** The [lookup example](ARCHITECTURE.md#shared-project-assets) returns a project, source and relative path. Another project requires an explicit, authorized request. |
| OpenClaw | [Multi-agent routing](https://docs.openclaw.ai/concepts/multi-agent) supports separate workspaces and sessions. Agents can use both workspace and [shared skills](https://docs.openclaw.ai/tools/skills). | **Did the reviewed file change before handoff?** The [delivery check](DELIVERY.md) uses a pinned digest and a dependency plan to flag affected steps when the file changes. |
| Codex | The [Codex app](https://openai.com/index/introducing-the-codex-app/) supports managing multiple agents working in parallel. | **Which reply matters first across tools?** The [monitor simulation](../examples/monitor/README.md#english) shows why Gemini needs your answer to Grok, then hands a fix to Claude Code while keeping a separate test with Codex. |

## One purchasing task, two changes

A team of eight is comparing software. A vendor charges 100 per seat per month with a ten-seat minimum. Counting active users gives 9,600 per year. The corrected annual cost is **10 × 100 × 12 = 12,000**. The most useful lesson is to check the minimum before calculating the annual cost.

Compare two new quotes independently with that first record. Keep the same team and report layout.

| Request | Table columns | Per-seat method | Prior total | Outcome |
| --- | --- | --- | --- | --- |
| Recheck the original quote | Keep | Keep | Keep | Retrieve 12,000 and the correction. The rejected 9,600 is still in the history. |
| Drop only the monthly price to 90 | Keep | Keep | Recalculate | The example applies the method to the new price and returns **10,800**. |
| Switch to billing per request | Keep | Withhold | Withhold | Wait for the new rate and usage data. The old formula supplies no amount. |

Run [these three tests](../test/quote-reuse.test.mjs) from the repository root with Node.js 20 or later. They need no network connection or model key.

```sh
node --test test/quote-reuse.test.mjs
```

**What drives the decision?** The example supplies quote fields, billing terms and review decisions. The [ledger](../src/work-ledger.mjs) finds the latest entry for each key in the project and compares its declared inputs. A reviewed item with matching inputs returns `reuse` and its contents. Changed inputs return `refresh` and the changed fields, withholding the old contents. An unreviewed latest revision returns `unverified` and prevents silent fallback to a prior revision.

**What requires judgment?** If a change in the source is never captured in the inputs, the ledger cannot infer it from a filename. The quotes are fictional. The host selects the method and performs the arithmetic. Automatic skill extraction from chat, analysis of patterns across tasks and full cross-platform scheduling are [design goals](ROADMAP.md).

## Try it on your own work

Pick two related tasks. Keep inputs, permissions and tools comparable. Record which steps you have to explain again and which results still apply. Change one condition that invalidates the old conclusion and check whether the agent still repeats it. Ask a new reviewer to locate the evidence behind the correction.

If your existing tools handle these cases reliably, keep your current process. If one step keeps requiring manual repair, [share a synthetic pair of tasks](https://github.com/linzi1760/flowkit-verify/issues/new?template=reuse_case.md).
