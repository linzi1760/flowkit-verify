# FlowKit

**Turn the work you do today into assets your next task can use.**

FlowKit keeps the steps, decisions and results of work shared by people and AI agents. When the next task starts, it finds prior templates, methods and results, then checks which ones still apply.

[简体中文](README.zh-CN.md) · [Architecture](docs/ARCHITECTURE.md) · [Work ledger](src/work-ledger.mjs) · [Share a recurring task](https://github.com/linzi1760/flowkit-verify/issues/new?template=reuse_case.md)

## What can you reuse from last week?

An agent counts five messages and reports five support tickets. A reviewer spots two follow-ups on existing tickets. Counting distinct ticket IDs gives **three tickets**.

Save only the finished report and the next person sees the number. They have to rediscover the counting rule.

[![Week one captures why follow-ups do not count as new tickets. Week two reuses the template and rule, then counts four tickets in the new data.](docs/demo/reuse-en.png)](docs/ARCHITECTURE.md)

Six new messages arrive in week two. FlowKit retrieves the template and the rule. The example applies them and reports **four tickets**. Last week's three still matters. It tells us volume went up by one, even though it cannot supply this week's total.

[Open the interactive example](docs/demo/reuse.html), select **Download raw file** on GitHub and open the saved HTML in a browser. Try switching from counting tickets to counting customers. The replay uses synthetic data.

## Run it across two processes

Node.js 20 or newer. After cloning, run offline with no third-party packages or model keys.

```sh
git clone https://github.com/linzi1760/flowkit-verify.git
cd flowkit-verify
node examples/reuse/demo.mjs
```

To test a session change, use a fresh directory and run the commands separately. Close the terminal after week one if you like. Run the second command from the same repository. It reads week one's work from disk.

```sh
node examples/reuse/demo.mjs --store .flowkit-demo --week 1
node examples/reuse/demo.mjs --store .flowkit-demo --week 2
```

| Saved in week one | Used in week two | Why |
|---|---|---|
| Report template | `reuse` | Same audience and layout |
| Counting rule and rationale | `reuse` | Still counting distinct ticket IDs |
| Three tickets | `refresh` the count, retain the baseline | The messages changed |

Without `--store`, the demo cleans up its temporary directory. Add `--json` to inspect decisions, inputs and reuse links. [Example code](examples/reuse/weekly.mjs) · [Cross-process test](test/reuse.test.mjs)

## How work becomes reusable

1. **Capture the reasoning.** `recordRun` keeps the goal, attempts, outcomes and reasons, including the rejected row count. The host selects which results to keep as reusable assets.
2. **Look up prior work first.** `planReuse` matches asset keys in the same project and checks input versions. An unreviewed revision prevents silent fallback to an older copy.
3. **Carry the source forward.** `readRun` retrieves the full history of a task. A reused asset links back through `reusedFrom`. New results belong to a new record, leaving the previous one intact.

[Design decisions](docs/ARCHITECTURE.md) · [Roadmap](docs/ROADMAP.md) · [Storage boundaries](SECURITY.md)

This reference implementation uses a trusted local directory and explicit project, key and input matches. The host supplies the history, input versions and review decisions. FlowKit does not ingest chat history, infer lessons or train models automatically.

### Existing verification tools

The repository URL and `flowkit-verify` command are unchanged. Use [FlowKit Verify](docs/DELIVERY.md) independently when a handoff requires file checks. [Specification](docs/SPEC.md) · [Delivery comparison](examples/delivery/demo.mjs)

## Why I built FlowKit

I'm [@linzi1760](https://github.com/linzi1760). When a project changes hands, tools or sessions, I want the next person to know where to look, which decisions still hold and what already failed.

**What do you keep having to explain from scratch?** [Share two related tasks using synthetic data](https://github.com/linzi1760/flowkit-verify/issues/new?template=reuse_case.md). Include what you kept, what changed and the step you wish you could skip.

[Contributing](CONTRIBUTING.md) · [CI](https://github.com/linzi1760/flowkit-verify/actions/workflows/ci.yml) · [Apache-2.0](LICENSE)
