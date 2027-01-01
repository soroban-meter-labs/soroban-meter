# What soroban-meter promises

Each promise names the test that fails if it is broken. Where there is no test, the page says so. The promises hold for v0.1.0 and for `main`, on Node 22.

To check one yourself, run its test by name:

```bash
node --test --test-name-pattern="nothing|in common" packages/cli/test/diff-nothing-compared.test.js
```

## The numbers

1. **A missing number is never shown as zero.** When the RPC does not return a value, it is `null` in the report, and it never counts as a regression.
   Tests: *missing values are n/a and never regress* in [`diff.test.js`](../packages/core/test/diff.test.js), *returns null when the RPC gives no events or unreadable ones* in [`events.test.js`](../packages/core/test/events.test.js).
2. **Ledger entries are counted as the network encodes them.** The counts match those of the `stellar-base` library for real testnet simulations.
   Test: *decodeFootprintCounts matches stellar-base on real testnet simulations* in [`xdr.test.js`](../packages/core/test/xdr.test.js).
3. **A failed call is recorded, not hidden.** Its error is in the output, and `meter run` exits with code 1.
   Tests: *run exits 1 and records the error when a scenario fails* and *run records a network failure as a failed scenario* in [`cli.test.js`](../packages/cli/test/cli.test.js).
4. **One failed call does not stop the others.** The remaining calls are still measured and saved.
   **No test yet** ([#143](https://github.com/soroban-meter-labs/soroban-meter/issues/143)). The tests for failed calls use a single call.

## The comparison

5. **A cost that rises by more than the threshold fails the check.** `meter diff` exits with code 1. It looks at CPU and the resource fee unless you choose other metrics.
   Test: *diff exits 1 when a metric regresses past the threshold* in [`cli.test.js`](../packages/cli/test/cli.test.js).
6. **Two reports with no call in common do not pass.** An empty baseline does pass, because it is a first run.
   Tests: *meter diff fails when the reports have no scenario in common* in [`diff-nothing-compared.test.js`](../packages/cli/test/diff-nothing-compared.test.js), *an empty baseline or one shared scenario still passes* in [`diff.test.js`](../packages/core/test/diff.test.js).
7. **A call that fails in the new report fails the check**, even if the baseline does not have that call.
   Tests: *a scenario that failed in head fails the diff* in [`diff.test.js`](../packages/core/test/diff.test.js), *meter diff exits 1 when a scenario missing from the baseline failed in head* in [`diff-failed-new.test.js`](../packages/cli/test/diff-failed-new.test.js).

## The capacity search (experimental)

8. **Limits come from the network, not from this code.** If one is missing or unreadable, the search stops instead of guessing.
   Tests: *reads the per-transaction limits from the network settings* and *fails instead of guessing when a limit is missing or not a number* in [`limits.test.js`](../packages/rpc/test/limits.test.js).
9. **An RPC failure is never reported as "does not fit".** The search stops with an error.
   Test: *an RPC failure stops the search instead of counting as not fitting* in [`capacity.test.js`](../packages/cli/test/capacity.test.js).

## Safety

10. **Keys in the path or credentials of an RPC URL are not saved or printed.** The hostname is kept, so a key in the hostname is not protected.
    Tests: *run never writes or prints a key from the RPC URL* and *run does not save credentials that fetch repeats in its error* in [`run-redact.test.js`](../packages/cli/test/run-redact.test.js).
11. **Build commands do not go through a shell.** Text in an argument cannot start another command. The command itself still runs on your machine, so use only capacity files you trust.
    Test: *build arguments are not run through a shell* in [`capacity.test.js`](../packages/cli/test/capacity.test.js).
12. **Nothing is submitted to the network.** The code calls two RPC methods, `simulateTransaction` and `getLedgerEntries`, and neither sends a transaction.
    **No test yet** that would notice a third method ([#144](https://github.com/soroban-meter-labs/soroban-meter/issues/144)).

## Running it

13. **Wrong input is told apart from a regression.** A bad option, a missing file or an invalid file exits with code 2, never 1.
    Tests: *meter run exits 2 on an unknown option* (and the same for `show` and `diff`) in [`unknown-option.test.js`](../packages/cli/test/unknown-option.test.js), *a missing report file is a usage error that names the file* in [`cli.test.js`](../packages/cli/test/cli.test.js).
14. **Temporary network problems are retried, and permanent ones are not.** Timeouts, connections that drop, HTTP 429 and HTTP 5xx are retried a limited number of times.
    Tests: *retries HTTP 503 and then succeeds*, *retries HTTP 429 and then succeeds*, *retries when reading the response body fails, and a later attempt can succeed*, *gives up after the configured number of retries* and *does not retry HTTP 400* in [`client.test.js`](../packages/rpc/test/client.test.js).
15. **There are no runtime dependencies.** The packages need only Node and each other.
    Test: *every package, the changelog and the install page have the same version* in [`version.test.js`](../packages/cli/test/version.test.js). It allows only dependencies with this project's own version number, so it fails when somebody adds an outside package with any other version.

CI runs all of these tests on Linux and Windows for every pull request.

## What is not promised

Exact costs, the same number twice, or anything about mainnet. See [what the numbers mean](troubleshooting.md#what-the-numbers-mean) and [what `meter capacity` does not tell you](capacity.md#what-it-does-not-tell-you).
