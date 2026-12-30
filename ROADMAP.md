# Roadmap

soroban-meter is early ([v0.1.0](https://github.com/soroban-meter-labs/soroban-meter/releases/tag/v0.1.0) is the first release) and has one maintainer, [@frankrichard99](https://github.com/frankrichard99). This page says what is planned, what is experimental, and what is out of scope. Each step has a target date. If a date has to move, this page and the milestone are updated.

Every planned item links to an issue. Items marked *idea* have no issue yet. The lists show the main items; each [milestone](https://github.com/soroban-meter-labs/soroban-meter/milestones) has all of them.

## v0.1.0: first release (23 December 2026, done)

- Measure calls, compare reports and fail CI on a regression
- Search for the largest input that fits, as an experiment
- Keep API keys out of reports and errors ([#55](https://github.com/soroban-meter-labs/soroban-meter/issues/55))
- Fail when a comparison compared nothing ([#93](https://github.com/soroban-meter-labs/soroban-meter/issues/93))

## v0.1.x: numbers you can trust

**Target: 31 January 2027**

Small fixes, released as they are ready. Measuring and comparing should be correct and safe before much is added.

- Report scenarios that already failed in the baseline ([#11](https://github.com/soroban-meter-labs/soroban-meter/issues/11))
- Validate metric types when loading a report ([#10](https://github.com/soroban-meter-labs/soroban-meter/issues/10))
- Notice when two reports come from different networks ([#56](https://github.com/soroban-meter-labs/soroban-meter/issues/56))
- Clearer errors for input files and network problems ([#91](https://github.com/soroban-meter-labs/soroban-meter/issues/91), [#92](https://github.com/soroban-meter-labs/soroban-meter/issues/92)). A clear error for an RPC answer that is not an object ([#98](https://github.com/soroban-meter-labs/soroban-meter/issues/98)) is merged but not released yet
- Publish the CLI to npm (*idea*)

## v0.2: easier to set up

**Target: 31 March 2027**

- Create a starter scenarios file with `meter init` ([#38](https://github.com/soroban-meter-labs/soroban-meter/issues/38))
- Build scenario transactions with stellar-cli ([#40](https://github.com/soroban-meter-labs/soroban-meter/issues/40))
- Custom HTTP headers for RPC providers ([#21](https://github.com/soroban-meter-labs/soroban-meter/issues/21))
- JSON output for `meter diff` ([#37](https://github.com/soroban-meter-labs/soroban-meter/issues/37))
- A threshold for each metric in `meter diff` ([#106](https://github.com/soroban-meter-labs/soroban-meter/issues/106))

## v0.3: clearer results

**Target: 30 June 2027**

- Regressions first in the Markdown diff ([#29](https://github.com/soroban-meter-labs/soroban-meter/issues/29))
- The diff as a pull request comment ([#44](https://github.com/soroban-meter-labs/soroban-meter/issues/44)) and as an HTML page ([#30](https://github.com/soroban-meter-labs/soroban-meter/issues/30))
- Outputs and the report artifact from the GitHub Action ([#61](https://github.com/soroban-meter-labs/soroban-meter/issues/61), [#42](https://github.com/soroban-meter-labs/soroban-meter/issues/42))
- Ledger entries and event size in report tables ([#82](https://github.com/soroban-meter-labs/soroban-meter/issues/82))
- Transaction size in `meter capacity` ([#83](https://github.com/soroban-meter-labs/soroban-meter/issues/83)), and running it from the Action ([#84](https://github.com/soroban-meter-labs/soroban-meter/issues/84))
- Compare capacity with an earlier result ([#111](https://github.com/soroban-meter-labs/soroban-meter/issues/111)), and check disk reads ([#110](https://github.com/soroban-meter-labs/soroban-meter/issues/110))
- More example contracts in Rust ([#115](https://github.com/soroban-meter-labs/soroban-meter/issues/115), [#116](https://github.com/soroban-meter-labs/soroban-meter/issues/116), [#117](https://github.com/soroban-meter-labs/soroban-meter/issues/117))

## Capacity testing (experimental)

Tools that compare costs measure a call at the input sizes you give them. The question here is different: how large can the input get before the call no longer fits in a transaction? `meter capacity` searches for that size. See [capacity testing](docs/capacity.md) for how it works, what was tested and what it does not check, and the [payout example](examples/payout/README.md) to try it.

It gave the same boundary as real testnet submissions for two test contracts. What is not known yet is whether developers want it, and how well it does on larger contracts. The next steps are in v0.3. Checking memory is an *idea*.

## Not planned

- Replacing stellar-cli or the Rust SDK's cost estimates
- Showing which line of a contract is expensive; [soroban-cost-profiler](https://github.com/Tollcraft/soroban-cost-profiler) works on that
- Static analysis of contract code
- A hosted service or dashboard
- Sending transactions or handling private keys

See [how soroban-meter compares with other tools](docs/comparison.md).

## Maintenance

There is one maintainer, so these are targets and not guarantees:

- First reply to a new issue or pull request within 24 to 48 hours
- Review of a ready pull request within 24 to 48 hours
- Security reports: see [SECURITY.md](SECURITY.md)

If the maintainer can no longer keep this up, the README will say so.

## Suggesting something

Open an [issue](https://github.com/soroban-meter-labs/soroban-meter/issues) or start a [discussion](https://github.com/soroban-meter-labs/soroban-meter/discussions). Describe the problem you have before the feature you want.
