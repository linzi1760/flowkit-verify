# What can you reuse next week?

[Home](../README.md) · [Architecture](ARCHITECTURE.md) · [简体中文](LEDGER.zh-CN.md) · [Work ledger](../src/work-ledger.mjs) · [Two-week example](../examples/reuse/demo.mjs)

Five support messages came in during week one, covering three tickets. Week two brings six messages. **Keep the report template and counting rule. Use last week's three only for comparison.** Applying the rule to the new data gives four tickets, up one from last week.

[![Two reports reuse the same method and count different tickets.](demo/reuse-en.png)](demo/reuse.html)

[Download the interactive example](demo/reuse.html) and open it locally. Switch to counting customers to see what needs review.

Run `node examples/reuse/demo.mjs` from the repository root to follow both weeks with synthetic data. The default run cleans up its temporary records. To see a second process use the first week's work, choose a fresh directory and run the weeks separately.

```sh
node examples/reuse/demo.mjs --store .flowkit-demo --week 1
node examples/reuse/demo.mjs --store .flowkit-demo --week 2
```

The ledger matches asset keys and versions within one project. For file lookup, see [shared project assets](ARCHITECTURE.md#shared-project-assets). The default lookup checks the current folder before that project's `shared/` directory.

## Week one · Capture the work, the decision and the result

| What to keep | Support report example | Where it lives |
|---|---|---|
| Process | Check five messages and find multiple replies on the same ticket. | Ordered `steps` record each `action` and `outcome`. |
| Decision | Count distinct ticket IDs because the number of replies can overstate ticket volume. | A step's `reason` explains the choice. Save the rule separately for reuse. |
| Assets | Keep the template, counting rule and weekly total separate so each can be assessed on its own. | Each asset has a `key`, text `content`, declared `inputs` and a `step` index pointing to its source. |

The caller uses `recordRun(root, run)` to save the goal, steps and assets, marking reviewed assets with `verified`. A failed approach can stay in the history without becoming a reusable asset.

## Week two · Bring prior work into a new task

```mermaid
flowchart LR
  A["Week one record"] --> B["Count distinct ticket IDs"]
  A --> C["3 tickets last week"]
  A --> T["Report template"]
  B -->|"Reuse rule"| E["4 tickets this week"]
  D["6 new messages"] -->|"Recount"| E
  T -->|"Reuse format"| F["Report · Up 1 ticket"]
  C -->|"Historical comparison"| F
  E --> F
```

1. **Request the assets.** `planReuse(root, { project, needs })` looks up the most recent record containing each key in the project. The [example](../examples/reuse/weekly.mjs) defines different `inputs` for each asset. The template depends on the audience, the rule on the policy version, and the count on both the policy version and a SHA-256 digest of the message list.
2. **Decide separately for each asset.** A verified asset with identical inputs returns `reuse` and its content. New data gives the count a `refresh` status. The caller can inspect `changed` and recompute it. An absent key returns `missing`. If the latest revision is `unverified`, the ledger never falls back to an older verified copy. Only `reuse` returns content.
3. **Keep historical values in context.** Read week one with `readRun(root, { project, runId })`. Check that the count was verified and both weeks use the same policy before comparing against three. The template and rule saved in week two point back to `week-1` through `reusedFrom`. The ledger checks that the source is the latest record for the key, is verified and matches the content and inputs. This week's four is a new result.

**Operating assumptions.** Use a trusted local directory with one writer at a time. The caller supplies the steps, verification decisions and input versions. A changed dataset with an unchanged version label can lead to stale reuse.

## Integrate with an existing project

Consider a research task. A team comparing sources notices that an older article describes a superseded rule. They add a date column. A later reviewer can reuse the header and see why the team chose it. Save the example as `check.mjs` at the repository root and run `node check.mjs`.

```js
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { recordRun, planReuse, readRun } from "./src/work-ledger.mjs";

const root = await mkdtemp(join(tmpdir(), "flowkit-notes-"));
const project = "research";
const need = { key: "comparison-columns", inputs: { audience: "editors" } };
try {
  await recordRun(root, {
    project, runId: "first-review", goal: "Compare two sources",
    steps: [{
      action: "Add a publication date column",
      outcome: "Both sources can be placed in time",
      reason: "An older source described a superseded rule."
    }],
    assets: [{ ...need, content: "Source | Date | Claim", step: 0, verified: true }]
  });
  const [columns] = await planReuse(root, { project, needs: [need] });
  if (columns.status !== "reuse") throw new Error("Review the columns first.");
  const prior = await readRun(root, { project, runId: columns.sourceRun });
  console.log(JSON.stringify({ columns: columns.content, why: columns.step.reason, goal: prior.goal }));
} finally {
  await rm(root, { recursive: true, force: true });
}
```

The example cleans up its temporary directory. For persistent use, choose a trusted local directory with hard-link support. The API refuses duplicate run IDs. The JSON files remain readable and editable, with no tamper protection. Keep sensitive material within the project's authorized scope. Each lookup currently reads the whole project history, so start with small projects.

## Verify files at handoff

For tasks that also require version and dependency checks, [FlowKit Verify](DELIVERY.md) provides both single-task and dependency-aware verification. File checks can inform a host's review decision. The validity of a reporting definition or research conclusion still needs its own review.
