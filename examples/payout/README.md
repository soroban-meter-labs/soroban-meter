# Example: how many recipients fit in one payout?

A small Rust contract that sends a token to every address in a list, and a capacity file that finds how long the list can be. It has no limit on the list, which is the kind of function where [`meter capacity`](../../docs/capacity.md) helps.

This is an example and has not been audited. Do not use it with real funds.

You need Rust with the `wasm32v1-none` target, [stellar-cli](https://developers.stellar.org/docs/tools/cli/stellar-cli) and Node 22. Run everything from this folder.

## Test the contract

```bash
cargo test
```

## Deploy it to testnet

This creates a throwaway testnet identity called `payout-demo`.

```bash
stellar keys generate payout-demo --network testnet --fund
stellar contract build
stellar contract deploy --wasm target/wasm32v1-none/release/payout.wasm --source payout-demo --network testnet
```

The last command prints the contract id.

## Find the limit

In Git Bash or a Linux shell, with your contract id:

```bash
export PAYOUT_ID=<CONTRACT_ID>
export SOURCE=payout-demo
node ../../packages/cli/bin/meter.js capacity meter.capacity.json
```

On 2026-12-23 this printed:

```
payout.pay
  fits up to 87 (searched 1 to 199, 9 simulations)
  88 does not fit: eventBytes 16,548 is over the limit of 16,384
```

Every transfer emits an event, and the network limits the total size of events. Simulation alone does not show this: it still succeeds for 199 recipients.

`build-transaction.mjs` makes the list of recipients and asks stellar-cli to build the transaction. Nothing is sent. To use this with your own contract, copy the script and change the call.

## Send it for real

Execution can need more CPU instructions than simulation reports. If a large payout fails with `resource_limit_exceeded`, add for example `--instruction-leeway 60000000` to `stellar contract invoke`.

## Known advisories

Checked on 2026-12-23. Security scanners report four advisories for this example's `Cargo.lock`. All come from the dependencies of `soroban-sdk` 30.1.0, the newest version, and `cargo update` finds no compatible fix.

| Crate | Advisory | About |
| --- | --- | --- |
| `chrono` | [RUSTSEC-2026-0543](https://osv.dev/RUSTSEC-2026-0543) | No longer maintained |
| `paste` | [RUSTSEC-2024-0436](https://osv.dev/RUSTSEC-2024-0436) | No longer maintained |
| `crypto-bigint` | [RUSTSEC-2026-0387](https://osv.dev/RUSTSEC-2026-0387) | Timing of some operations |
| `curve25519-dalek` | [RUSTSEC-2026-0620](https://osv.dev/RUSTSEC-2026-0620) | Arithmetic bug with AVX-512 |

They are used to build and test the contract on your computer. `cargo tree` does not list them among the crates compiled into the contract. The soroban-meter packages do not use Rust.
