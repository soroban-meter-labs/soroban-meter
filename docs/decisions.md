# Design decisions

Why some things are the way they are. If you want to change one, open an issue first.

## No runtime dependencies

**Decision:** packages depend only on each other and on Node.

**Why:** the tool runs in CI, sometimes next to secrets, so there should be little to audit.

**Cost:** some code that a library would provide is written here, such as the reader for Stellar's binary format in `packages/core/src/xdr.js`. It only handles the types it needs and is tested against real testnet data.

## Simulation, not local execution

**Decision:** numbers come from an RPC server's `simulateTransaction`.

**Why:** it measures the compiled contract against real ledger state.

**Cost:** it needs a deployed contract and a network, and results vary a little between runs. Tools that measure inside `cargo test` do not have these limits; see the [comparison](comparison.md).

## Reports have a version

**Decision:** every report has `version: 1`, and other versions are rejected.

**Why:** baselines are committed and can be months old. A clear error is better than comparing numbers that changed their meaning.

**Rule:** a new optional field keeps version 1. Changing or removing a field needs a new version. For example, `eventBytes` was added without one, and reports without it compare as `n/a`.

## A missing value is `null`, never zero

**Decision:** a number the RPC did not provide is `null`, shown as `-` or `n/a`.

**Why:** zero would look like a measurement, and a later real value would look like a regression.

## Network limits are read, not hard-coded

**Decision:** `meter capacity` asks the network for its limits on every run, and stops if one is missing.

**Why:** validators can change limits, and an old limit would give a wrong answer without any sign of it.

## Build commands do not use a shell

**Decision:** `meter capacity` starts the build command with a list of arguments.

**Why:** it behaves the same on Windows and Linux, and nothing in an argument can start another command.

**Cost:** pipes and variables do not work, so a function that takes a list needs a small script.
