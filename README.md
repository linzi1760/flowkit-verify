# FlowKit Verify

**Did your AI agent deliver the file you reviewed?**

FlowKit Verify checks local files against a trusted plan. When an artifact changes, it tells you which downstream checks must wait and which can still run.

[简体中文](README.zh-CN.md) · [Architecture](docs/ARCHITECTURE.md) · [Example plan](examples/delivery/plan.json) · [Share a case](https://github.com/linzi1760/flowkit-verify/issues/new?template=delivery_case.md)

[![Changing true to null fails the version check. The page passes independently and the handoff is blocked.](docs/demo/delivery-en.png)](docs/ARCHITECTURE.md)

*Synthetic example · Both files contain 18 bytes of valid JSON including a trailing LF. The image shows the first 12 hex digits. The verifier checks the full SHA-256 digest.*

## How a changed file passes review

You approved `{"approved":true}`. A later step rewrites it as `{"approved":null}`. Run two sets of checks on that same edited file.

| Rule | Approval file | Independent page | Handoff check |
|---|---|---|---|
| File exists and JSON parses | PASS | PASS | **PASS** |
| Also match the digest saved at review | FAIL | PASS | **BLOCKED** |

The first rule misses the change. The second catches it and blocks the handoff. The page check has no dependency on the approval file, so its result is still available. [Read the control test](test/demo.test.mjs)

## Try the comparison

Use Node.js 20 or newer. After cloning, run offline without installing dependencies or setting a model key.

```sh
git clone https://github.com/linzi1760/flowkit-verify.git
cd flowkit-verify
node examples/delivery/demo.mjs --compare
```

```text
Scenario       approval      page          handoff       result
basic          PASS          PASS          PASS          PASS
pinned         FAIL          PASS          BLOCKED       FAIL
```

Drop `--compare` to try four cases including recovery and a missing browser check. Add `--json` for the underlying evidence. The demo uses a temporary directory. A successful exit only means the demo finished.

**Prefer a visual walkthrough?** Open [delivery.html](docs/demo/delivery.html), choose **Download raw file** and open the saved HTML in your browser to replay all four cases offline.

## Use it after your agent

Keep the rules and expected digests outside the agent's write access. Stop writers and check a stable copy of the workspace.

```sh
node src/cli.mjs verify examples/task.en.json --workspace examples/workspace --json
```

- **One task.** Adapt the [task file](examples/task.en.json). Check regular files, SHA-256, exact substrings and JSON syntax. In CI, proceed only on exit code `0`. [Exit codes and reports](docs/SPEC.md)
- **Dependent tasks.** Declare prerequisites in [verifyPlan](src/verify-plan.mjs). A node whose prerequisites did not pass gets `BLOCKED`. Its `blockedBy` list names the direct blockers. [Integration example](docs/ARCHITECTURE.md#integrate-with-an-existing-project)

### When do you need other evidence?

A digest match establishes that the bytes match the baseline. A reviewer still has to decide if the baseline is correct. Finding “Download” in HTML cannot prove a button works. Require a click and this version returns `INCOMPLETE` so the host can seek browser evidence. [Security boundaries](SECURITY.md)

## Why I built FlowKit

I'm [@linzi1760](https://github.com/linzi1760). Designing multi-agent workflows kept bringing me back to the handoff. Once another model, a person or a build step touches the work, which review decisions still hold?

I moved acceptance criteria out of the prompt and into a plan I could run again. This repository shares the [FlowKit architecture](docs/ARCHITECTURE.md) and the delivery verifier. The single-task CLI shipped in v0.1.0. The dependency checks and demos run from this source tree. The full console, model routing and automated repairs are outside this repository.

**What slipped through your checks?** [Share a synthetic example](https://github.com/linzi1760/flowkit-verify/issues/new?template=delivery_case.md) with the error your checks missed and the next step you would have blocked. I'm especially interested in coding agent integrations and recovery.

[Design note](docs/why-agent-done-is-not-delivery.md) · [Roadmap](docs/ROADMAP.md) · [Contributing](CONTRIBUTING.md) · [CI](https://github.com/linzi1760/flowkit-verify/actions/workflows/ci.yml) · [Apache-2.0](LICENSE)
