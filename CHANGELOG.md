# Changelog

All notable changes are recorded here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- `action`: `comment: true` posts and updates a single pull request comment with the Markdown diff, skipping gracefully when write access is unavailable (#44).
- `docs`: `npm run check:docs` now verifies `#heading` anchors on relative and same-page Markdown links, ignoring headings inside code blocks (#113).
- `cli`: `meter run` accepts `--concurrency` from 1 to 8 while preserving scenario order (#36).
- `cli`: `meter run` and `meter capacity` accept `--timeout` and `--retries` for RPC requests (#101).
- `report`, `cli`: `renderReportHeader` formats a report's network and generation time (omitting missing fields and never printing `rpcUrl`), and `meter show` prints it above the plain-text table (#59).
- `cli`: `meter build <spec.json>` writes a scenarios file by running `stellar contract invoke --build-only` for each entry, without a shell (#40).
- `action`: a `capacity` input runs `meter capacity`, fails the job when a call no longer fits and writes the result to the job summary (#84).
- `core`: `diffReports` returns `networks` and `networkMismatch`; `meter diff` and the Markdown diff warn when the reports come from different networks (#56).
- `action`: outputs `report-path` and `passed`, so a later step can use the report and the result of the comparison. A regression still fails the job (#61).
- `action`: uploads `meter-report.json` as an artifact named `meter-report`, also when the comparison fails (#42).

### Changed
- `action`: uses `actions/setup-node@v7` like the workflows, and Dependabot now checks `packages/action` every week (#112).

### Fixed
- `rpc`: a connection that drops while the response body is read is retried like other network errors, instead of failing on the first attempt (#99).
- `cli`: `meter run` exits with code 2 before any RPC call when `--out` is an existing directory (#92).
- `rpc`: throw `RpcError` when a JSON response parses to `null` or another non-object value (#98).
- `cli`: `meter diff --metrics cpuInsns,cpuInsns` compared the metric twice and counted its regression twice; each metric is now compared once (#95).
- `cli`: `meter run` exits with code 2 and points to `docs/configuration.md` when a scenario still has the placeholder from `examples/scenarios.example.json`. It used to send the placeholder to the network (#33).
- `cli`: a build program that cannot start exits with code 2, says why and is not retried. A `.cmd` or `.bat` file on Windows used to end in `spawn EINVAL` and exit code 3 (#108).
- `cli`: `meter run` checks `network`, `rpcUrl` and `instructionLeeway` in the scenarios file and exits with code 2 before any RPC call when one is wrong. The value of `rpcUrl` is not shown, because it can contain an API key (#96).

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
