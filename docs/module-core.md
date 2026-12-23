# Module: core

Package `@soroban-meter/core` in `packages/core`. Pure functions, no dependencies, no I/O.

## Public API

| Export | Purpose |
| --- | --- |
| `parseSimulation(result)` | Turn the JSON-RPC `result` of `simulateTransaction` into a `Measurement`: `{ ok, error, cpuInsns, memBytes, readBytes, writeBytes, readOnlyEntries, readWriteEntries, eventBytes, minResourceFee, latestLedger }`. The JSDoc typedef in `src/parse.js` gives each field's type and when it is `null`. |
| `decodeResourceTail(b64)` | Read instructions, read bytes, write bytes and resource fee from base64 `SorobanTransactionData`. |
| `decodeFootprintCounts(b64)` | Count the read-only and read-write ledger entries in the footprint of base64 `SorobanTransactionData`. Throws on malformed XDR. |
| `countEventBytes(result)` | Bytes that count towards the network limit on contract events: contract and system events plus the return value. `null` when the RPC does not return events. |
| `base64ToBytes(b64)` | Base64 to `Uint8Array`, rejecting empty input. |
| `createReport({ network, rpcUrl, scenarios })` | Build a version 1 report. |
| `validateReport(report)` | Throw if a report is malformed or has duplicate scenario names. |
| `diffReports(base, head, { maxIncreasePct, minDelta, metrics })` | Compare two reports. `maxIncreasePct` may be a number or per-metric object with an optional `default`; each row includes its effective `maxIncreasePct`. `minDelta` defaults to `0`. Returns `rows`, `added`, `removed`, `failed`, `regressions`, `nothingCompared` and `passed`. |
| `parseThreshold(input)` | `"5%"` or `5` to the number 5. |
| `checkLimits(measurement, limits)` | Compare a `Measurement` with network limits. Returns `rows`, `exceeded` and `unchecked` (limits the measurement has no value for). |
| `findCapacity({ from, to, probe })` | Binary search for the largest size for which `probe(size)` resolves to `{ fits: true }`. |
| `METRICS` | `cpuInsns`, `memBytes`, `readBytes`, `writeBytes`, `readOnlyEntries`, `readWriteEntries`, `eventBytes`, `minResourceFee`. |

## How resources are decoded

`SorobanTransactionData` is `ext`, then `resources` (footprint, instructions, read bytes, write bytes), then `resourceFee`. Everything after the footprint is fixed width, so the last 20 bytes are always instructions (u32), read bytes (u32), write bytes (u32) and resourceFee (i64), whatever the size of the footprint. `decodeResourceTail` reads exactly those bytes.

The footprint is two arrays of `LedgerKey`: the entries the call only reads (`readOnlyEntries`) and the entries it may write (`readWriteEntries`). Each entry it touches adds to the fee, so the counts are worth gating on. Keys have different sizes (a contract data key holds an address and an `ScVal` of any shape), so `decodeFootprintCounts` walks every key with a small reader for the XDR types a footprint can contain: the `ext` union (including the archived-entry indices of `SorobanResourcesExtV0`), every `LedgerKey` type, `SCAddress` and `ScVal`. It only accepts data that ends exactly at the 20-byte tail, so a walk that went wrong cannot produce a count. `parseSimulation` sets both counts to `null` when decoding fails; it never throws for them.

The tests check the counts against simulations captured from testnet (`test/fixtures/testnet-simulations.json`), decoded independently with `@stellar/stellar-base`.

## How event bytes are counted

The network limits the total size of the events a transaction emits, and counts the return value too. Diagnostic events and events from calls that were rolled back are left out. On testnet (2026-12-23) a call that made 87 token transfers was counted by the network as 16,360 bytes, which is 87 events of 188 bytes plus a 4-byte return value.

## Diff statuses

`regression` (increase above both thresholds), `increased` (up but within the percentage threshold or at most `minDelta`), `unchanged`, `improved`, `n/a` (a value is missing on either side). `maxIncreasePct` values and `minDelta` must be finite, non-negative numbers. A scenario that fails in head fails the whole diff, whether or not it is in the baseline. If no scenario of the baseline is in head, `nothingCompared` is `true` and the diff does not pass. An empty baseline is treated as a first run and passes. A new scenario that fails is listed in both `added` and `failed`.

## Tests

`node --test packages/core/test`
