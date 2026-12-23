# How soroban-meter compares

Several tools measure what Soroban contracts cost, and most are more mature than this one. This page is meant to help you pick, even if that means picking another tool.

Checked on 2026-12-23 by reading each project's README and issues. The other tools were not run. If something is wrong or out of date, please [open an issue](https://github.com/soroban-meter-labs/soroban-meter/issues).

## Which one to use

| You want | Consider |
| --- | --- |
| A pull request check with comments, cost history and network limits | [Budget Gate](https://github.com/BudgetGate/soroban-budget-core) |
| Limits asserted inside your Rust tests | [soroban-budget-assert](https://github.com/Tollcraft/soroban-budget-assert) |
| Snapshots from `cargo test`, without a network | [soroban-cost-snapshot](https://github.com/olliollicrypt/soroban-cost-snapshot) or [Soroban-Profiler](https://github.com/CollinsKRO/Soroban-Profiler) |
| To see where in the contract the cost comes from | [soroban-cost-profiler](https://github.com/Tollcraft/soroban-cost-profiler) |
| To track changes in network prices | [soroban-cost-estimator](https://github.com/Stellar-Cost-Labs/soroban-cost-estimator) |
| Contract file size and ledger snapshot checks | [soroban-gas-lens](https://github.com/stellar-dove-labs/soroban-gas-lens) |
| The cost of one call, now | [stellar-cli](https://developers.stellar.org/docs/tools/cli/stellar-cli), with `stellar contract invoke --cost` |
| To find the largest input that still fits in a transaction | soroban-meter, with [`meter capacity`](capacity.md) (experimental) |
| A small Node tool or library that turns simulations into JSON and compares them | soroban-meter |

## Budget Gate and soroban-meter

Budget Gate is the closest tool. It uses the same method: simulate calls through an RPC, save the result, compare, and fail CI on an increase. It also started earlier.

| | Budget Gate | soroban-meter |
| --- | --- | --- |
| Measures with | RPC `simulateTransaction` | RPC `simulateTransaction` |
| Released builds | Yes, for Linux, macOS and Windows | No, the release is source code (v0.1.0) |
| Compares with a baseline | Yes | Yes |
| Thresholds per contract function | Yes | No |
| Shows the share of network limits used | Yes, read live | Only in `meter capacity`, read live |
| Searches for the largest input that fits | Not described | Yes, experimental |
| Pull request comment | Yes | No, job summary only ([#44](https://github.com/soroban-meter-labs/soroban-meter/issues/44)) |
| Cost history and dashboard | Yes | No |
| Can execute calls, not only simulate | Yes, optional | No |
| Resource fee compared | No ([open issue](https://github.com/BudgetGate/soroban-budget-core/issues/133)) | Yes |
| Written in | Go, with a TypeScript action | JavaScript, no runtime dependencies |
| Importable from Node | Not described | Yes, from a clone; not on npm yet |

**What Budget Gate does better:** nearly everything needed for a pull request check today. If that is what you want, use it.

**Where soroban-meter differs:** it can search for the largest input that fits, it compares the resource fee, it is small enough to read in one sitting, and its parsing, comparison and rendering are separate Node modules you can import.

## Rust test tools

soroban-budget-assert, soroban-cost-snapshot and Soroban-Profiler measure inside `cargo test`. That is faster, needs no deployed contract, and puts limits next to the code. soroban-budget-assert can also check how cost grows with input size, and has a separate command that simulates on testnet.

soroban-meter needs a deployed contract and an RPC. In return it measures the compiled contract against real ledger state.
