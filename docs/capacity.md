# Capacity testing

`meter capacity` answers one question: **how large can an input get before the call no longer fits in a transaction?** For example, how many recipients a payout can have, or how many accounts one call can update.

It is experimental. It was tested on two contracts on testnet and has not been run on mainnet.

## Why a successful simulation is not enough

The network limits what one transaction may use, and `simulateTransaction` does not check all of those limits. On testnet on 2026-12-23, simulation succeeded for calls the network then rejected:

| Contract function | Simulation succeeded at | Largest size accepted | Next size, rejected because of |
| --- | --- | --- | --- |
| Update one ledger entry per account | 300 accounts | 200 | 201: more than 200 written entries |
| Send a token to each recipient | 199 recipients | 87 | 88: more than 16,384 bytes of events |

`meter capacity` reported 200 and 87. Both were then compared with real testnet submissions of the sizes in the table.

## Usage

Write a capacity file, here `meter.capacity.json`:

```json
{
  "network": "testnet",
  "capacity": [
    {
      "name": "batch.credit",
      "from": 1,
      "to": 600,
      "atLeast": 100,
      "build": ["stellar", "contract", "invoke", "--id", "<CONTRACT_ID>", "--source", "<IDENTITY>", "--network", "testnet", "--build-only", "--", "credit", "--count", "{size}"]
    }
  ]
}
```

Then run:

```bash
node ../soroban-meter/packages/cli/bin/meter.js capacity meter.capacity.json
```

```
batch.credit
  fits up to 200 (searched 1 to 600, 12 simulations)
  201 does not fit: readWriteEntries 201 is over the limit of 200
```

A table of every checked limit follows, then the `atLeast` result. Progress goes to stderr.

| Field | Required | Default | Notes |
| --- | --- | --- | --- |
| `network`, `rpcUrl` | no | `testnet` | Same as in the [scenarios file](configuration.md#scenarios-file). `--network` and `--rpc-url` override them. |
| `capacity[].name` | yes | none | Unique. |
| `capacity[].from` | no | `1` | Smallest size to try. |
| `capacity[].to` | yes | none | Largest size to try. |
| `capacity[].atLeast` | no | none | Exit with code 1 if fewer than this fit. Use it to fail CI. |
| `capacity[].build` | yes | none | Program and arguments that print a base64 transaction. `{size}` is replaced in the arguments. |

`--json` prints the result as JSON. Exit codes are 0 when every entry passes, 1 when the smallest size does not fit or `atLeast` is not met, and 2 or 3 for [other errors](configuration.md#exit-codes).

### Inputs that are lists

`{size}` is a number. If your function takes a list, point `build` at a small script that makes a list of that length and prints the transaction, for example `["node", "build-transaction.mjs", "{size}"]`. The [payout example](../examples/payout/README.md) has such a script and the Rust contract it calls.

The build command is started directly and not through a shell, so pipes, `&&` and variables do not work in it. On Windows, `.cmd` and `.bat` files cannot be started this way; use `node` with a script. **The command runs on your machine, so only use capacity files you trust.**

## How it works

1. Read the current per-transaction limits from the network. They are not hard-coded, because validators can change them.
2. Simulate the smallest and the largest size, then halve the range until the boundary is found.
3. A size fits when its simulation succeeds and nothing it uses is over a limit.

Nothing is submitted, and no keys are read by soroban-meter.

## What it does not tell you

- **Not every limit is checked.** Checked: CPU instructions, disk read bytes, write bytes, written entries, footprint entries and event bytes. Not checked: memory, transaction size and the number of entries read from disk.
- **CPU is an estimate.** Execution can need more instructions than simulation reports. The 87-recipient call above failed when submitted with the simulated amount, failed again with 2,000,000 extra instructions, and succeeded with 60,000,000 extra (`--instruction-leeway` in stellar-cli). `meter capacity` prints a warning when CPU is at 80% of the limit or more.
- **It assumes bigger is never cheaper.** If a size does not fit, larger sizes are not tried.
- **Any failed simulation counts as "does not fit".** Read the reason it prints: it may be a bug or a missing balance and not a limit.
- **The answer depends on ledger state and input.** Longer values or entries that do not exist yet can lower the number.
