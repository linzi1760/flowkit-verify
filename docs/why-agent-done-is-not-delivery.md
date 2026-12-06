# Why “Done” Is Not Delivery: Making AI Agent Work Verifiable

An AI agent can finish a run, return a success message, and still fail to deliver what the user asked for.

That gap is easy to miss because many agent workflows treat execution status as the final answer. But a completed process is only evidence that a process stopped. It is not, by itself, evidence that the requested artifact exists, matches the required constraints, or is ready to hand over.

FlowKit Verify explores a narrower and more testable question:

> Before we accept an agent's completion claim, what can we independently check?

## 1. Separate execution from verification

The agent performs the work. A verifier inspects the resulting artifacts against an explicit task contract.

```mermaid
flowchart TD
    A[User defines goal and acceptance criteria] --> B[AI agent performs the work]
    B --> C[Artifacts are written to the workspace]
    C --> D[FlowKit Verify inspects declared artifacts]
    D --> E{Required checks}
    E -->|All supported checks pass| F[PASS]
    E -->|A required check fails| G[FAIL]
    E -->|Evidence is missing or unsupported| H[INCOMPLETE]
    F --> I[Human or delivery system decides whether to accept]
    G --> I
    H --> I
```

This separation matters. The verifier does not ask the same agent whether it did a good job. It reads files from the local workspace and evaluates deterministic conditions declared in a task file.

The task contract is still important: FlowKit Verify checks the criteria it is given; it does not infer the user's full intent or prove that the criteria themselves are complete.

## 2. What v0.1.0 checks

The initial reference implementation intentionally supports a small set of deterministic checks:

| Check | What is inspected |
|---|---|
| `file-exists` | A regular file exists inside the workspace and a declared allowed path. |
| `sha256` | The SHA-256 digest of the actual file bytes matches the expected digest. |
| `text-contains` | A UTF-8 file contains the exact expected text. |
| `json-valid` | A file is valid UTF-8 JSON and can be parsed. |

Each criterion is marked required or optional. The overall result uses three states:

- **PASS** — every required criterion supported by this version was evaluated and passed.
- **FAIL** — at least one required criterion failed.
- **INCOMPLETE** — required evidence could not be evaluated, or no required criteria were defined.

Unsupported checks do not silently pass. They return `INCOMPLETE`.

## 3. A small example

A task file can declare the paths and evidence that matter:

```json
{
  "schemaVersion": "flowkit.verify/v1",
  "taskId": "website-delivery",
  "allowedPaths": ["dist/"],
  "criteria": [
    {
      "id": "entry-file",
      "type": "file-exists",
      "path": "dist/index.html",
      "required": true
    },
    {
      "id": "required-copy",
      "type": "text-contains",
      "path": "dist/index.html",
      "expectedText": "Welcome",
      "required": true
    }
  ]
}
```

The verifier checks the actual files on disk. It can also emit a JSON report for another tool or a human reviewer.

Try the included example:

```bash
git clone https://github.com/linzi1760/flowkit-verify.git
cd flowkit-verify
node ./src/cli.mjs verify ./examples/task.en.json \
  --workspace ./examples/workspace \
  --locale en
```

For Simplified Chinese output, use `--locale zh-CN` and the Chinese example task.

## 4. Why keep the first version small?

A verifier becomes difficult to trust if its own boundary is unclear. The first release therefore avoids arbitrary command execution, model calls, network access, and runtime dependencies.

It focuses on checks that can be repeated and inspected locally. This makes the behavior easier to understand and the failure modes easier to test.

The design principle is simple:

**A completion message is a claim. A check against an actual artifact is evidence.**

## 5. What this version does not prove

FlowKit Verify v0.1.0 is an initial reference implementation, not a complete agent governance platform.

A `PASS` means only that the required checks declared in the task file and supported by this version passed. It does **not** prove:

- that the deliverable is semantically correct or fully satisfies the user's intent;
- that the agent did not modify files outside the declared paths;
- that a command reported by an external agent really ran;
- that the workspace is protected by an operating-system sandbox;
- that the report is signed or tamper-proof.

For untrusted agents, use an OS-level sandbox or isolated environment. Review the task contract before relying on its result.

## 6. Where the project goes next

The roadmap identifies candidate work such as Git diff scope checks, signed evidence manifests, validator adapters, browser evidence, and agent integration examples. These are planned directions, not shipped features.

The project will move forward only when each capability has an implementation, tests, a security review, and documentation.

## Try it and challenge the design

- Repository: [linzi1760/flowkit-verify](https://github.com/linzi1760/flowkit-verify)
- Chinese documentation: [README.zh-CN.md](../README.zh-CN.md)
- Specification: [SPEC.md](SPEC.md)
- Security boundaries: [SECURITY.md](../SECURITY.md)
- Roadmap: [ROADMAP.md](ROADMAP.md)

Reproducible issues, test cases, and focused contributions are welcome. The most useful feedback is not “add more AI”; it is a concrete case where a completion claim should or should not be accepted, and the evidence that would justify that decision.
