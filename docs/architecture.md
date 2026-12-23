# Architecture

```
scenarios.json ──▶ cli ──▶ rpc ──▶ Soroban RPC
                    │        │
                    │        ▼
                    │      core.parseSimulation ──▶ report.json
                    ├──▶ core.diffReports(base, head)
                    └──▶ report.renderReportTable / renderDiffMarkdown
```

- **core** has no dependencies and does no I/O. It turns an RPC `result` into a flat measurement, builds and validates reports, and compares two reports.
- **rpc** is the only package that talks to the network. It validates input, sends one JSON-RPC request, and retries network errors, timeouts, HTTP 429 and HTTP 5xx with exponential backoff.
- **report** renders data from core as text and Markdown. It never reads files.
- **cli** wires them together, owns argument parsing, file I/O and exit codes. `main(argv, io)` takes its streams and `fetch` as arguments, so tests run it in-process with a fake RPC.
- **action** is a composite GitHub Action that calls the cli.

Design choices, with the reasons in [design decisions](decisions.md):

- **No runtime dependencies.** The package is small, easy to audit and needs no install step beyond linking workspaces.
- **Reports are plain JSON** with a `version` field so they can be committed as baselines.
- **A failed scenario is data, not a crash.** It is recorded with `ok: false` and the error text, so one broken call does not hide the others.
