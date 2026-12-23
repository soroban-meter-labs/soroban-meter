# soroban-meter

**Measure what each Soroban contract call costs (CPU instructions, ledger I/O, fees) and fail CI when a change makes it more expensive.** It complements the official [stellar-cli](https://developers.stellar.org/docs/tools/cli/stellar-cli) and Stellar RPC: they build and simulate, soroban-meter records the numbers and compares them over time. It does not replace either.

[![CI](https://github.com/soroban-meter-labs/soroban-meter/actions/workflows/ci.yml/badge.svg)](https://github.com/soroban-meter-labs/soroban-meter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Soroban contracts run under hard resource limits, and fees follow resource use. A small refactor can push a function over a limit or double its fee, and teams usually find out late. soroban-meter turns the RPC's `simulateTransaction` result into a small JSON report, and `meter diff` compares two reports and exits non-zero on a regression.

> **Status: early version, [v0.1.0](https://github.com/soroban-meter-labs/soroban-meter/releases/tag/v0.1.0).** It was tested on testnet, not on mainnet. The core, RPC client, report renderers, CLI and GitHub Action work and are tested. See [what the numbers mean](docs/troubleshooting.md#what-the-numbers-mean) before you trust a threshold. The GitHub Action was run from a second repository, [action-smoke](https://github.com/soroban-meter-labs/action-smoke), on 2026-12-23: [one job passed against a matching baseline and one failed on a regression, as intended](https://github.com/soroban-meter-labs/action-smoke/actions/runs/51331845335). That covered one read-only testnet call on a Linux runner.

## Quickstart (2 minutes, no Stellar account needed)

Needs **Node 22+**. There are no runtime dependencies.

```bash
git clone https://github.com/soroban-meter-labs/soroban-meter
cd soroban-meter
npm install
npm test
npm run demo      # shows a sample report and a sample regression, from committed fixtures
```

Or open the repo in a Codespace / dev container: it runs `npm install && npm test` for you ([`.devcontainer/devcontainer.json`](.devcontainer/devcontainer.json)).

### Measure a real contract

For a full example from an empty folder, follow the [testnet tutorial](docs/tutorial-testnet.md). In short:

1. Build the transaction for one call with stellar-cli (check `stellar contract invoke --help` for your version):

   ```bash
   stellar contract invoke --id <CONTRACT_ID> --source <IDENTITY> --network testnet --build-only -- transfer --from <A> --to <B> --amount 10
   ```

   It prints a base64 transaction envelope.
2. Put it in a scenarios file (see [`examples/scenarios.example.json`](examples/scenarios.example.json)):

   ```json
   { "network": "testnet", "scenarios": [{ "name": "token.transfer", "transaction": "AAAAAgAAAA..." }] }
   ```
3. Measure, then compare after your change. Run these from your contract's folder, with `../soroban-meter` replaced by the path to your clone:

   ```bash
   node ../soroban-meter/packages/cli/bin/meter.js run meter.scenarios.json --out base.json      # on main
   node ../soroban-meter/packages/cli/bin/meter.js run meter.scenarios.json --out head.json      # on your branch
   node ../soroban-meter/packages/cli/bin/meter.js diff base.json head.json --max-increase 5%    # exit 1 on regression
   ```

> **Do not run `npx meter`.** soroban-meter is not published to npm yet, and the npm package named `meter` is an unrelated project.

### Find the largest input that fits (experimental)

A simulation can succeed for a call the network then rejects. `meter capacity` searches for the largest input that stays within the network's limits:

```
payout.pay
  fits up to 87 (searched 1 to 199, 9 simulations)
  88 does not fit: eventBytes 16,548 is over the limit of 16,384
```

Real testnet submissions agreed: 87 recipients went through and 88 were rejected. See [capacity testing](docs/capacity.md), including what it does not check.

### Live testnet smoke test

`meter run` was tested against the Stellar Testnet RPC (`https://soroban-testnet.stellar.org`) using the native XLM SAC (`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`). The read-only `balance` call in `testnet-smoke.scenarios.json` was simulated, not submitted, and the report is saved as `testnet-report.json` (CPU 141,406 instructions, 144 read bytes, 0 write bytes, min fee 7,166 stroops). The RPC did not return a memory figure, so `memBytes` is `null` in this report; see [what the numbers mean](docs/troubleshooting.md#what-the-numbers-mean).

## Architecture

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

The packages are JavaScript. The [example contract](examples/payout/README.md) they are tested with is Rust. For how a run works step by step, see [architecture](docs/architecture.md).

## Modules

Each module is a workspace package with its own tests, docs page and `module:<name>` label.

| Module | Package | What it does | Docs |
| --- | --- | --- | --- |
| core | [`packages/core`](packages/core) | Decode simulation results, build and validate reports, diff them | [module-core](docs/module-core.md) |
| rpc | [`packages/rpc`](packages/rpc) | `simulateTransaction` client with timeouts and retries, network presets | [module-rpc](docs/module-rpc.md) |
| report | [`packages/report`](packages/report) | Plain-text tables and Markdown output | [module-report](docs/module-report.md) |
| cli | [`packages/cli`](packages/cli) | The `meter` command: `run`, `show`, `diff`, `capacity` | [module-cli](docs/module-cli.md) |
| action | [`packages/action`](packages/action) | Composite GitHub Action | [module-action](docs/module-action.md) |

## Configuration

Scenarios file fields (full reference: [docs/configuration.md](docs/configuration.md)):

| Field | Default | Notes |
| --- | --- | --- |
| `network` | `testnet` | `testnet` has a built-in public RPC URL. `mainnet` needs `rpcUrl`. |
| `rpcUrl` | network preset | Overridden by `--rpc-url`. |
| `instructionLeeway` | not sent | Sent to the RPC as `resourceConfig.instructionLeeway`. |
| `scenarios[].name` | required | Unique name used to match scenarios between reports. |
| `scenarios[].transaction` | required | Base64 transaction envelope with one `invokeHostFunction` operation. |

CLI exit codes: `0` success, `1` failed scenario, regression or too little capacity, `2` usage or input error, `3` unexpected error.

## Docs

| I want to | Read |
| --- | --- |
| Get started | [Install](docs/install.md), [testnet tutorial](docs/tutorial-testnet.md) |
| Understand the numbers | [Concepts and glossary](docs/concepts.md), [FAQ](docs/faq.md) |
| Find the largest input that fits | [Capacity testing](docs/capacity.md), [payout example](examples/payout/README.md) |
| Look something up | [Configuration](docs/configuration.md), [Troubleshooting](docs/troubleshooting.md) |
| Choose between tools | [Comparison with other tools](docs/comparison.md) |
| Work on soroban-meter | [CONTRIBUTING](CONTRIBUTING.md), [Development](docs/DEVELOPMENT.md), [Architecture](docs/architecture.md), [Design decisions](docs/decisions.md) |
| See what is planned or changed | [ROADMAP](ROADMAP.md), [ISSUES](ISSUES.md), [CHANGELOG](CHANGELOG.md) |

## Contributing

[Open issues](https://github.com/soroban-meter-labs/soroban-meter/issues) are labelled by module and effort, with good first issues for newcomers. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Comment on an issue to claim it and wait to be assigned.

## License

[MIT](LICENSE)
