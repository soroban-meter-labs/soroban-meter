# Architecture

```mermaid
flowchart LR
    scenarios[/"Scenarios file"/] --> cli
    capacity[/"Capacity file"/] --> cli
    action["action<br/>GitHub Action"] --> cli

    subgraph packages["soroban-meter packages"]
        cli["cli<br/>the meter command"]
        rpc["rpc<br/>requests and retries"]
        core["core<br/>decode, compare, find limits"]
        report["report<br/>text and Markdown"]
        cli --> rpc
        cli --> core
        cli --> report
    end

    rpc <--> network[("Soroban RPC")]
    cli --> json[/"JSON report"/]
    report --> out["Terminal or<br/>job summary"]
```

## What happens when you measure and compare

```mermaid
sequenceDiagram
    actor Dev as You or CI
    participant CLI as cli
    participant RPC as rpc
    participant Net as Soroban RPC
    participant Core as core

    Dev->>CLI: meter run
    loop each scenario
        CLI->>RPC: transaction
        RPC->>Net: simulateTransaction
        Net-->>RPC: resources and fee
        RPC-->>CLI: result
        CLI->>Core: parseSimulation
    end
    CLI-->>Dev: JSON report
    Dev->>CLI: meter diff base head
    CLI->>Core: diffReports
    CLI-->>Dev: table, exit code 1 on a regression
```

## The packages

Each one is a workspace package with its own tests, docs page and `module:<name>` label.

| Package | What it does | Docs |
| --- | --- | --- |
| [`packages/core`](../packages/core) | Decode simulation results, build and validate reports, compare them | [module-core](module-core.md) |
| [`packages/rpc`](../packages/rpc) | `simulateTransaction` client with timeouts and retries, network presets | [module-rpc](module-rpc.md) |
| [`packages/report`](../packages/report) | Plain-text tables and Markdown output | [module-report](module-report.md) |
| [`packages/cli`](../packages/cli) | The `meter` command: `run`, `show`, `diff`, `capacity` | [module-cli](module-cli.md) |
| [`packages/action`](../packages/action) | Composite GitHub Action | [module-action](module-action.md) |

How they divide the work:

- **core** has no dependencies and does no I/O. It turns an RPC `result` into a flat measurement, builds and validates reports, and compares two reports.
- **rpc** is the only package that talks to the network. It validates input, sends one JSON-RPC request, and retries network errors, timeouts, HTTP 429 and HTTP 5xx with exponential backoff.
- **report** renders data from core as text and Markdown. It never reads files.
- **cli** wires them together, owns argument parsing, file I/O and exit codes. `main(argv, io)` takes its streams and `fetch` as arguments, so tests run it in-process with a fake RPC.
- **action** is a composite GitHub Action that calls the cli.

Design choices, with the reasons in [design decisions](decisions.md):

- **No runtime dependencies.** The package is small, easy to audit and needs no install step beyond linking workspaces.
- **Reports are plain JSON** with a `version` field so they can be committed as baselines.
- **A failed scenario is data, not a crash.** It is recorded with `ok: false` and the error text, so one broken call does not hide the others.
