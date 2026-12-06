# FlowKit Verify

[![CI](https://github.com/linzi1760/flowkit-verify/actions/workflows/ci.yml/badge.svg)](https://github.com/linzi1760/flowkit-verify/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/linzi1760/flowkit-verify)](https://github.com/linzi1760/flowkit-verify/releases/latest)
[![License](https://img.shields.io/github/license/linzi1760/flowkit-verify)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)

**Evidence-first verification for AI agent task deliveries.**

FlowKit Verify checks whether declared delivery requirements are supported by files and evidence that can be inspected locally. It is a small, dependency-free Node.js CLI designed to sit after an AI agent has finished its work.

[简体中文文档](README.zh-CN.md) · [Specification](docs/SPEC.md) · [Security](SECURITY.md) · [Roadmap](docs/ROADMAP.md)

## Why

An agent saying "done" is not the same as a task being complete.

FlowKit Verify provides deterministic checks for:
- Required files and artifact paths.
- Declared allowed-path boundaries.
- SHA-256 hashes of actual file bytes.
- Exact text requirements.
- JSON syntax validity.

It returns one of three machine-readable outcomes:

| Status | Meaning |
|---|---|
| `PASS` | Every required check supported by this version passed. |
| `FAIL` | At least one required check failed. |
| `INCOMPLETE` | Required evidence is missing or a check is not supported. |

## Quick start

Requirements: Node.js 20 or newer.

```bash
git clone https://github.com/linzi1760/flowkit-verify.git
cd flowkit-verify
npm install -g .
flowkit-verify verify ./examples/task.en.json \
  --workspace ./examples/workspace \
  --locale en
```

Chinese output:

```bash
flowkit-verify verify ./examples/task.zh-CN.json \
  --workspace ./examples/workspace \
  --locale zh-CN
```

Run the test suite:

```bash
npm test
```

No model API key, database, network connection, or third-party package is required for local verification.

## What it does not claim

FlowKit Verify is intentionally narrow in v0.1.0.

- It does not execute shell commands or run an AI agent.
- It does not independently validate a command result merely because that result is written in a JSON file.
- It does not determine whether a deliverable is semantically correct.
- It does not prove that no out-of-scope file was changed.
- It is not an OS sandbox, access-control system, or digital-signature service.

A `PASS` means the required checks defined in the task file passed. It is not a universal guarantee that the whole project is correct.

## Supported checks

| Type | What is checked |
|---|---|
| `file-exists` | The target is a regular file inside the workspace and allowed paths. |
| `sha256` | The SHA-256 digest of actual file bytes matches `expectedSha256`. |
| `text-contains` | UTF-8 text contains the exact `expectedText`. |
| `json-valid` | The target is valid UTF-8 JSON. |

Unsupported check types return `INCOMPLETE`, never `PASS`.

## Task file

See [`examples/task.en.json`](examples/task.en.json) and [`examples/task.zh-CN.json`](examples/task.zh-CN.json).

Every task declares:
- `schemaVersion`: currently `flowkit.verify/v1`.
- `taskId`: a stable task identifier.
- `allowedPaths`: explicit relative paths or directory prefixes (a trailing `/` means prefix).
- `criteria`: required or optional checks.

## Design principles

1. **Evidence before claims.** A model's self-reported success is not accepted as independent proof.
2. **Fail closed.** Unsafe paths, symbolic links, missing files, and unsupported checks cannot produce a false `PASS`.
3. **Local-first.** Verification runs against a workspace on the user's machine.
4. **Bilingual by design.** CLI help and human-readable reports support English and Simplified Chinese.
5. **Small surface area.** No model API, no arbitrary command execution, and no runtime dependencies.

## Project status

`v0.1.0` is an initial reference implementation. It demonstrates a small set of deterministic artifact checks. Browser behavior, command execution, Git diff auditing, semantic evaluation, signatures, and enterprise policy management are not implemented.

See [Roadmap](docs/ROADMAP.md) for the next steps.

## Demo and launch materials

- [Demo subtitles and voiceover scripts](docs/demo/README.md)
- [Bilingual launch kit and community guidance](docs/launch/LAUNCH-KIT.md)

The downloadable 30-second video is an animated CLI walkthrough, not a live screen recording. The FAIL and INCOMPLETE scenes are illustrative scenarios, not separately recorded test runs.

## Technical note

**Why “Done” Is Not Delivery: Making AI Agent Work Verifiable**

Read the [English article](docs/why-agent-done-is-not-delivery.md) or its [简体中文版本](docs/为什么Agent说完成不等于真正交付.md) to understand the design problem, the checks implemented in v0.1.0, and the limits the project deliberately does not claim to solve.

## Contributing

Issues, reproducible bug reports, documentation improvements, and focused pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## License

Apache-2.0. See [LICENSE](LICENSE).
