<p align="center">
  <img src="docs/assets/banner.svg" width="100%" alt="soroban-meter: measure what each Soroban contract call costs. Bars rise toward a dashed limit line. Bar 87 just fits under it, and bar 88 crosses it. Illustration, not to scale.">
</p>

<p align="center">
  <a href="https://github.com/soroban-meter-labs/soroban-meter/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/soroban-meter-labs/soroban-meter/ci.yml?branch=main&amp;style=for-the-badge&amp;label=CI" height="20" alt="CI status"></a>
  <a href="https://github.com/soroban-meter-labs/soroban-meter/releases"><img src="https://img.shields.io/github/v/release/soroban-meter-labs/soroban-meter?include_prereleases&amp;style=for-the-badge&amp;label=release" height="20" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-57606a?style=for-the-badge" height="20" alt="License: MIT"></a>
  <a href="https://github.com/soroban-meter-labs/soroban-meter/blob/main/docs/faq.md"><img src="https://img.shields.io/badge/status-early%20%C2%B7%20testnet%20only-d8431f?style=for-the-badge" height="20" alt="Status: early, testnet only"></a>
  <a href="docs/tutorial-testnet.md"><img src="https://img.shields.io/badge/tutorial-testnet-2c6e3b?style=for-the-badge" height="20" alt="Tutorial: measure a contract on testnet"></a>
  <a href="https://github.com/soroban-meter-labs/soroban-meter/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22"><img src="https://img.shields.io/github/issues/soroban-meter-labs/soroban-meter/good%20first%20issue?style=for-the-badge&amp;label=good%20first%20issues&amp;color=7057ff" height="20" alt="Open good first issues"></a>
</p>

# soroban-meter

**Measure what each Soroban contract call costs (CPU instructions, ledger I/O, fees) and fail CI when a change makes it more expensive.**

## The problem

Soroban contracts run under hard resource limits, and fees follow resource use. A small refactor can push a function over a limit or double its fee, and nothing in a normal test run says so. Teams usually find out late.

## What it does

- **Measures.** `meter run` simulates your calls through a Soroban RPC and saves the numbers as a small JSON report.
- **Compares.** `meter diff` compares two reports and exits with code 1 when a cost rose by more than you allow.
- **Finds the limit** (experimental). `meter capacity` searches for the largest input that still fits in one transaction.

It works next to the official [stellar-cli](https://developers.stellar.org/docs/tools/cli/stellar-cli) and Stellar RPC and does not replace either. They build and simulate; soroban-meter records the numbers and compares them over time.

## Status

- **Early version.** [v0.1.0](https://github.com/soroban-meter-labs/soroban-meter/releases/tag/v0.1.0) is the first release, and it is source code only. There is no npm package yet.
- **Testnet only.** It was tested on testnet and never on mainnet. [What was tested on testnet](docs/testnet-results.md) has the calls, numbers and dates.
- **Working and tested:** the core, RPC client, report renderers, CLI and GitHub Action.
- **Lightly tested:** the GitHub Action ran from a second repository, with one read-only call on a Linux runner. `meter capacity` was compared with real submissions for two contracts.

Read [what the numbers mean](docs/troubleshooting.md#what-the-numbers-mean) before you trust a threshold, and see [what soroban-meter promises](docs/guarantees.md), with the test behind each promise.

## Quick start

Two minutes, and no Stellar account. You need **Node 22+**; there are no runtime dependencies.

```bash
git clone https://github.com/soroban-meter-labs/soroban-meter
cd soroban-meter
npm install
npm test
npm run demo      # shows a sample report and a sample regression, from committed fixtures
```

A Codespace or dev container runs the install and the tests for you ([`.devcontainer/devcontainer.json`](.devcontainer/devcontainer.json)).

> **Do not run `npx meter`.** The npm package named `meter` is an unrelated project.

### Measure your own contract

The [testnet tutorial](docs/tutorial-testnet.md) starts from an empty folder. In short:

1. Build the transaction for one call with stellar-cli. It prints a base64 transaction envelope (check `stellar contract invoke --help` for your version):

   ```bash
   stellar contract invoke --id <CONTRACT_ID> --source <IDENTITY> --network testnet --build-only -- transfer --from <A> --to <B> --amount 10
   ```

2. Put it in a scenarios file, like [`examples/scenarios.example.json`](examples/scenarios.example.json):

   ```json
   { "network": "testnet", "scenarios": [{ "name": "token.transfer", "transaction": "AAAAAgAAAA..." }] }
   ```

3. Measure before and after your change. Run this from your contract's folder, with `../soroban-meter` replaced by the path to your clone:

   ```bash
   node ../soroban-meter/packages/cli/bin/meter.js run meter.scenarios.json --out base.json      # on main
   node ../soroban-meter/packages/cli/bin/meter.js run meter.scenarios.json --out head.json      # on your branch
   node ../soroban-meter/packages/cli/bin/meter.js diff base.json head.json --max-increase 5%    # exit 1 on regression
   ```

Every field, option and exit code is in [configuration](docs/configuration.md). In GitHub Actions, use the [Action](docs/module-action.md).

### Find the largest input that fits

A simulation can succeed for a call the network then rejects. `meter capacity` looks for that boundary:

```
payout.pay
  fits up to 87 (searched 1 to 199, 9 simulations)
  88 does not fit: eventBytes 16,548 is over the limit of 16,384
```

Real testnet submissions agreed: 87 recipients went through and 88 were rejected. See [capacity testing](docs/capacity.md).

## How it works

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

The RPC's `simulateTransaction` returns the resources a call should reserve. soroban-meter decodes them, writes a report, and compares reports without going back to the network, so a baseline can be committed next to your code. The packages are JavaScript; the [example contract](examples/payout/README.md) is Rust. [Architecture](docs/architecture.md) shows a run step by step and what each package does.

## Limits

- **The numbers are estimates.** They are reservations recommended by a simulation, and they move a little with ledger state.
- **It needs a deployed contract and an RPC.** Tools that measure inside `cargo test` need neither.
- **Memory is often missing.** The RPC may not return it. A missing value is shown as missing and never counts as a regression.
- **`meter capacity` does not check every limit.** Memory, transaction size and the number of disk reads are [not checked](docs/capacity.md#what-it-does-not-tell-you).
- **It does not show which line is expensive**, send transactions, or handle private keys.

## Closest tools

- **[Budget Gate](https://github.com/BudgetGate/soroban-budget-core)** uses the same method and does more for pull requests today: comments, cost history and released builds.
- **[soroban-budget-assert](https://github.com/Tollcraft/soroban-budget-assert)** puts limits inside your Rust tests, with no deployed contract.

soroban-meter is the one to pick for a small Node tool or library, a comparison that includes the resource fee, or the search for the largest input. The [full comparison](docs/comparison.md) covers more tools and says when another one is the better choice.

## Roadmap

A checked box is in a release unless it says otherwise. [ROADMAP.md](ROADMAP.md) has every step and what is not planned.

**v0.1.0: first release (done)**

- [x] Measure calls and fail CI on a regression
- [x] Search for the largest input that fits, as an experiment
- [x] Keep API keys out of reports and errors ([#55](https://github.com/soroban-meter-labs/soroban-meter/issues/55))
- [x] Fail when a comparison compared nothing ([#93](https://github.com/soroban-meter-labs/soroban-meter/issues/93))

**v0.1.x: numbers you can trust (target: 31 January 2027)**

- [x] A clear error when the RPC answer is not an object ([#98](https://github.com/soroban-meter-labs/soroban-meter/issues/98)), merged but **not released yet**
- [ ] Report calls that already failed in the baseline ([#11](https://github.com/soroban-meter-labs/soroban-meter/issues/11))
- [ ] Check metric types when a report is loaded ([#10](https://github.com/soroban-meter-labs/soroban-meter/issues/10))
- [x] Notice reports from different networks ([#56](https://github.com/soroban-meter-labs/soroban-meter/issues/56)), merged but **not released yet**
- [ ] Publish the CLI to npm (idea)

**v0.2: easier to set up (target: 31 March 2027)**

- [ ] Start a scenarios file with `meter init` ([#38](https://github.com/soroban-meter-labs/soroban-meter/issues/38))
- [x] Build transactions with stellar-cli ([#40](https://github.com/soroban-meter-labs/soroban-meter/issues/40)), merged but **not released yet**
- [ ] JSON output for `meter diff` ([#37](https://github.com/soroban-meter-labs/soroban-meter/issues/37))

**v0.3: clearer results (target: 30 June 2027)**

- [ ] The diff as a pull request comment ([#44](https://github.com/soroban-meter-labs/soroban-meter/issues/44))
- [x] Capacity checks from the GitHub Action ([#84](https://github.com/soroban-meter-labs/soroban-meter/issues/84)), merged but **not released yet**
- [ ] Fail when the largest input that fits gets smaller ([#111](https://github.com/soroban-meter-labs/soroban-meter/issues/111))

## Docs

| I want to | Read |
| --- | --- |
| Get started | [Install](docs/install.md), [testnet tutorial](docs/tutorial-testnet.md) |
| Understand the numbers | [Concepts and glossary](docs/concepts.md), [FAQ](docs/faq.md) |
| Know what I can rely on | [Guarantees](docs/guarantees.md), [testnet results](docs/testnet-results.md) |
| Find the largest input that fits | [Capacity testing](docs/capacity.md), [payout example](examples/payout/README.md) |
| Look something up | [Configuration](docs/configuration.md), [Troubleshooting](docs/troubleshooting.md) |
| Work on soroban-meter | [Development](docs/DEVELOPMENT.md), [Architecture](docs/architecture.md), [Design decisions](docs/decisions.md) |
| Get help or see who decides | [SUPPORT](SUPPORT.md), [GOVERNANCE](GOVERNANCE.md), [MAINTAINERS](MAINTAINERS.md) |
| See every issue and change | [ISSUES](ISSUES.md), [CHANGELOG](CHANGELOG.md) |

## Contributing

[Open issues](https://github.com/soroban-meter-labs/soroban-meter/issues) are labelled by module and effort, with good first issues for newcomers. Comment on one to claim it and wait to be assigned. [CONTRIBUTING.md](CONTRIBUTING.md) shows where each kind of change goes.

### Contributors

Thank you to [@akinosho-oluwatimilehin](https://github.com/akinosho-oluwatimilehin), [@beckyb-11](https://github.com/beckyb-11), [@BestBisong](https://github.com/BestBisong), [@BuddiBisong](https://github.com/BuddiBisong), [@Codesmith313](https://github.com/Codesmith313), [@Dani-Google](https://github.com/Dani-Google), [@devchinon](https://github.com/devchinon), [@efebeh-11](https://github.com/efebeh-11), [@Fr0styBox](https://github.com/Fr0styBox), [@jay23606](https://github.com/jay23606), [@JosephOladele](https://github.com/JosephOladele), [@Josh-leaz](https://github.com/Josh-leaz), [@Just-busayo](https://github.com/Just-busayo), [@Mike008-Div](https://github.com/Mike008-Div), [@Poda204](https://github.com/Poda204), [@temmy-lang23](https://github.com/temmy-lang23), [@Vic-Soso](https://github.com/Vic-Soso) and [@WebDeveloper-Jose](https://github.com/WebDeveloper-Jose) for their merged work.

## License

[MIT](LICENSE)
