# Changelog

All notable changes are recorded here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Fixed
- `rpc`: throw `RpcError` when a JSON response parses to `null` or another non-object value (#98).

## [0.1.0] - 2026-12-23

The first release. It is an early version: it was tested on testnet, not on mainnet.

### Added
- `core`: `parseSimulation`, `decodeResourceTail`, report creation and validation, `diffReports`.
- `core`: `eventBytes` metric, the size of contract events plus the return value, which the network limits per transaction.
- `cli`: `meter capacity` (experimental) searches for the largest input that fits the network limits. `core`: `checkLimits` and `findCapacity`.
- Example: a Rust payout contract with a capacity file, in `examples/payout`. CI runs its tests.
- Dependabot watches the Rust example, and its README lists the known advisories in `soroban-sdk` dependencies.
- `rpc`: `getNetworkLimits` reads the current per-transaction limits from the network.
- `rpc`: `simulateTransaction` client with timeouts and retries, `testnet` preset.
- Docs: roadmap, development guide and a comparison with other Soroban cost tools.
- Package metadata, READMEs and licenses for publishing to npm. Not published yet.
- `report`: plain-text and Markdown renderers.
- `cli`: `meter run`, `meter show`, `meter diff`.
- `action`: composite GitHub Action.
- CI: a weekly OpenSSF Scorecard run. The result is a workflow artifact and is not published.
- Docs: rendered architecture diagrams instead of text drawings.
- Docs: concepts and glossary, FAQ, and design decisions.
- Docs: a testnet tutorial that measures a state-changing call and catches a regression.
- Documentation, CI, contributor tooling and 40 scoped issues.
- Docs: tested instructions for running `meter` from a clone. The `npx meter` instructions are gone, because that npm name belongs to an unrelated package.
- `core`: `readOnlyEntries` and `readWriteEntries`, the number of ledger entries a call reads and writes, decoded from the footprint by `decodeFootprintCounts`. Both are in `METRICS`, so `meter diff --metrics` can gate on them (#14).
- `rpc`: retry delays get 50% to 150% random jitter, so parallel runs hitting a rate limit spread their retries out. `simulateTransaction` takes a `random` option to make the jitter deterministic in tests (#18).
- `ISSUES.md` is generated from GitHub and separates open and closed issues.

### Fixed
- `core`, `report`, `cli`: `meter diff` fails when the two reports have no scenario in common. It used to say OK without comparing anything (#93).
- `cli`: `meter toString` and other names inherited by every object no longer crash; they are unknown commands (#90).
- `core`: `diffReports` (and `meter diff`) no longer passes when a scenario that is missing from the baseline failed in head.
- `rpc`: reject inherited object property names as unknown network presets.
- `core`: `parseSimulation` documents its return value with a `Measurement` JSDoc typedef, so editors autocomplete its fields (#5).
- `cli`: `meter run` fails with exit code 2 before any RPC call when the `--out` directory does not exist (#54).
- `rpc`: `simulateTransaction` throws `TypeError` before sending when `timeoutMs` is not a positive integer or `retries` or `retryDelayMs` is not a non-negative integer. `retries: NaN` used to retry forever (#17).
- `cli`, `rpc`: API keys and credentials in the RPC URL are no longer written to reports or repeated in error messages. Adds `redactUrl` (#55).

[Unreleased]: https://github.com/soroban-meter-labs/soroban-meter/compare/v0.1.0...main
[0.1.0]: https://github.com/soroban-meter-labs/soroban-meter/releases/tag/v0.1.0
