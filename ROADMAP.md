# Roadmap

soroban-meter is early (v0.1, no release yet) and has one maintainer, [@frankrichard99](https://github.com/frankrichard99). This page says what is planned, what is only being explored, and what is out of scope. There are no dates, because they would be guesses.

Every planned item links to an issue. Items marked *idea* have no issue yet.

## v0.1: numbers you can trust

The first release. Measuring and comparing should be correct and safe before anything is added.

- Keep API keys out of reports and errors ([#55](https://github.com/soroban-meter-labs/soroban-meter/issues/55), done)
- Report scenarios that already failed in the baseline ([#11](https://github.com/soroban-meter-labs/soroban-meter/issues/11))
- Validate metric types when loading a report ([#10](https://github.com/soroban-meter-labs/soroban-meter/issues/10))
- Notice when two reports come from different networks ([#56](https://github.com/soroban-meter-labs/soroban-meter/issues/56))
- Publish the CLI to npm (*idea*)

## v0.2: easier to set up

- Create a starter scenarios file with `meter init` ([#38](https://github.com/soroban-meter-labs/soroban-meter/issues/38))
- Build scenario transactions with stellar-cli ([#40](https://github.com/soroban-meter-labs/soroban-meter/issues/40))
- Custom HTTP headers for RPC providers ([#21](https://github.com/soroban-meter-labs/soroban-meter/issues/21))
- JSON output for `meter diff` ([#37](https://github.com/soroban-meter-labs/soroban-meter/issues/37))

## Exploring: capacity testing

**This is not a feature yet and may not become one.**

Tools that compare costs, including this one, measure a call at the input sizes you give them. The question here is different: how large can the input get before the call no longer fits in a transaction?

One experiment was run on testnet on 2026-12-23, with a contract function that writes one ledger entry per account:

- Simulation succeeded for 300 accounts.
- The network allows 200 written entries per transaction. Submitting 200 accounts worked. Submitting 201 was rejected.

So a successful simulation does not mean a call can run. A search for the largest size that fits could report that before users hit it. What is not known yet: whether it gives useful answers for real contracts, and whether developers want it.

## Not planned

- Replacing stellar-cli or the Rust SDK's cost estimates
- Showing which line of a contract is expensive; [soroban-cost-profiler](https://github.com/Tollcraft/soroban-cost-profiler) works on that
- Static analysis of contract code
- A hosted service or dashboard
- Sending transactions or handling private keys

See [how soroban-meter compares with other tools](docs/comparison.md).

## Maintenance

There is one maintainer, so these are targets and not guarantees:

- First reply to a new issue or pull request within 3 days
- Review of a ready pull request within 5 days
- Security reports: see [SECURITY.md](SECURITY.md)

If the maintainer can no longer keep this up, the README will say so.

## Suggesting something

Open an [issue](https://github.com/soroban-meter-labs/soroban-meter/issues) or start a [discussion](https://github.com/soroban-meter-labs/soroban-meter/discussions). Describe the problem you have before the feature you want.
