# How FlowKit decides whether a handoff can proceed

[Home](../README.md) · [简体中文](DELIVERY.zh-CN.md) · [Source](../src/verify-plan.mjs) · [Runnable plan](../examples/delivery/plan.json)

I split an agent task into two decisions. **Orchestration** assigns work. **Verification** establishes which version of an artifact meets which conditions. Switching the model or handing work to a person should leave the acceptance criteria intact.

## System boundary

```mermaid
flowchart TB
  G["User goal and permissions"] --> P["Plan artifacts, dependencies and checks"]
  P --> W["Worker · human, tool or agent"]
  W --> S["Hold a stable candidate snapshot"]
  P --> T["Keep checks and reviewed digests independent"]
  subgraph V["FlowKit Verify · this repository"]
    D["Validate tasks and dependencies"] --> F["Read artifacts and evaluate criteria"]
    F --> R["Aggregate reports and name blockers"]
  end
  T --> D
  S --> F
  R --> H{"Host decision"}
  H -->|"Pass"| A["Hand off the same snapshot with evidence"]
  H -->|"Fail"| B["Repair and recheck"]
  H -->|"Incomplete"| C["Obtain evidence or request review"]
  B --> S
```

The host owns everything outside the box. It can turn coding, writing, research or office tasks into artifact contracts and assign workers and reviewers. **The verification module starts with a plan and a workspace and stops at a report.** It does not dispatch agents, freeze a live workspace, edit deliverables or publish them.

## How a host can compose a real task

Suppose a user wants to change a download page, preserve the copy and verify the download button. This reference design places the verifier inside a broader FlowKit workflow. A host can adopt one layer at a time.

| Layer | Decision for the host | Evidence for the next step |
|---|---|---|
| Goal and permissions | Allow edits only to the page. Separate preserving text from verifying a click. | Task ID, plan revision and authorized scope |
| Planning | Let copy review and page checks proceed independently. Require both before handoff. | Dependency graph, input versions and node owners |
| Execution | Pick a capable tool, bound the call budget and obtain permission for external transfers. | Attempt ID, outcome and candidate files |
| Review | Have a reviewer approve content, a verifier check file versions and a browser check the download. | Reports tied to the candidate, outstanding checks |
| Repair and handoff | Bound repairs and recheck before delivering the same version. | Artifact snapshot, evidence and unresolved items |

**Why avoid a universal retry loop?** A changed file can be restored and rechecked locally. A disconnected external request might already have taken effect. Look up the original attempt before resending. If browser evidence is missing, rereading HTML cannot supply it. These recovery decisions belong to the host.

## A failure cheap checks can miss

The reviewed file contains `{"approved":true}`. The candidate contains `{"approved":null}`. Both have one trailing LF. Run `node examples/delivery/demo.mjs --json` to reproduce the comparison.

| Observation | Reviewed | Replaced |
|---|---|---|
| Name | approval.json | approval.json |
| UTF-8 bytes | 18 | 18 |
| JSON syntax | Valid | Valid |
| SHA-256 prefix | `e5db55f55a3c` | `561944be7d43` |
| Can the handoff check run? | Yes, if the page passes too | No, `HASH_MISMATCH` |

The verifier compares all 64 hexadecimal characters. Matching bytes say nothing about the reviewer's authority or the quality of the baseline. If the worker can replace the trusted digest, the check loses its independence.

## Design decisions

1. **Validate before reading artifacts.** [verifyPlan](../src/verify-plan.mjs) checks every task's format, duplicate IDs, duplicate edges, missing parents and cycles. A sequential topological traversal makes decisions reproducible. Independent branches still run after a failed prerequisite elsewhere.
2. **Read local evidence.** [verifyTask](../src/verify.mjs) inspects scoped files for regular-file existence, substrings, syntax or a digest. A worker's success report cannot supply a passing check. Optional checks affect the counts only.
3. **Separate failures, gaps and skipped work.** A mismatch is `FAIL`. A required check with no evaluator can produce `INCOMPLETE`. A dependent node gets `BLOCKED`, a null report and the immediate prerequisite IDs in `blockedBy`. A plan fails on any failure, passes only if every node passes and is incomplete otherwise.
4. **Re-read on recovery.** Each invocation checks all eligible nodes again. The verification plan has no persistent result cache or cross-process resume. Safe reuse would require binding rules, inputs, upstream versions and verifier versions, then invalidating all affected descendants.

Exact byte comparison also catches changes to line endings. Use it for frozen artifacts and review any intentional update to the baseline. A substring check can find a headline, even in an HTML comment. A working button requires browser evidence.

## Integrate with an existing project

Save this as `check.mjs` at the repository root and run `node check.mjs`. It checks the example page before inspecting the summary file.

```js
import { verifyPlan } from "./src/verify-plan.mjs";

const page = {
  schemaVersion: "flowkit.verify/v1", taskId: "page",
  allowedPaths: ["dist/index.html"],
  criteria: [{ id: "title", type: "text-contains", path: "dist/index.html",
    expectedText: "Welcome to the demo" }]
};
const summary = {
  schemaVersion: "flowkit.verify/v1", taskId: "summary",
  allowedPaths: ["reports/summary.json"],
  criteria: [{ id: "format", type: "json-valid", path: "reports/summary.json" }]
};
const result = await verifyPlan(
  [{ task: page }, { task: summary, dependsOn: ["page"] }],
  { workspace: "examples/workspace", locale: "en" }
);
console.log(JSON.stringify(result, null, 2));
process.exitCode = result.status === "PASS" ? 0 : 1;
```

This example maps both non-passing outcomes to exit code 1. The single-task CLI has [distinct exit codes](SPEC.md). An edge controls evaluation order. Proving that the summary was generated from this page requires a separate input-output binding.

For real integrations, stop writers and pin the candidate snapshot first. The verifier reads per criterion and cannot guarantee an atomic view during concurrent writes. Retain the report with the exact files checked. Hold delivery on errors.

## Contribute a counterexample

Run `node --test test/demo.test.mjs`. The first [control experiment](../test/demo.test.mjs) checks the same file twice in a temporary workspace. The same-size edit passes existence and JSON checks. Adding the reviewed digest catches it. [Share a case](https://github.com/linzi1760/flowkit-verify/issues/new?template=delivery_case.md) where another check would miss a change, especially across tools.
