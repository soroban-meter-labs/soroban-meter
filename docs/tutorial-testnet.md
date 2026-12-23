# Tutorial: catch a cost regression on testnet

You will deploy a small counter contract to the Stellar testnet, measure one call, make the contract more expensive, and see `meter diff` fail. It takes about ten minutes, most of it the first contract build.

You need:

- Node 22 or newer and git
- [Rust](https://www.rust-lang.org/tools/install) with the contract target: `rustup target add wasm32v1-none`
- [stellar-cli](https://developers.stellar.org/docs/tools/cli/stellar-cli)
- A Bash shell. On Windows, use Git Bash.

Everything here uses testnet and a throwaway key. Never put a mainnet key in these commands.

## 1. Get soroban-meter and a contract project

Run this in an empty folder. It puts both projects side by side.

```bash
git clone https://github.com/soroban-meter-labs/soroban-meter
npm install --prefix soroban-meter
stellar contract init counter-demo --name counter
cd counter-demo
```

Every later command runs in `counter-demo`.

## 2. Write the contract

```bash
cat > contracts/counter/src/lib.rs <<'EOF'
#![no_std]
use soroban_sdk::{contract, contractimpl, symbol_short, Env, Symbol};

const COUNT: Symbol = symbol_short!("COUNT");

#[contract]
pub struct Counter;

#[contractimpl]
impl Counter {
    pub fn increment(env: Env) -> u32 {
        let count: u32 = env.storage().persistent().get(&COUNT).unwrap_or(0) + 1;
        env.storage().persistent().set(&COUNT, &count);
        count
    }
}
EOF
```

## 3. Build and deploy it

```bash
stellar keys generate meter-demo --network testnet --fund
stellar contract build
stellar contract deploy --wasm target/wasm32v1-none/release/counter.wasm --source meter-demo --network testnet > contract-id.txt
cat contract-id.txt
```

`--fund` asks the testnet faucet for test XLM. The last command prints a contract ID that starts with `C`.

## 4. Record the call to measure

`--build-only` prints the transaction instead of sending it. It is not signed.

```bash
TX=$(stellar contract invoke --id "$(cat contract-id.txt)" --source meter-demo --network testnet --build-only -- increment)
echo '{ "network": "testnet", "scenarios": [{ "name": "counter.increment", "transaction": "'"$TX"'" }] }' > meter.scenarios.json
```

## 5. Measure the baseline

```bash
node ../soroban-meter/packages/cli/bin/meter.js run meter.scenarios.json --out base.json
```

```
scenario           cpu insns  mem bytes  read bytes  write bytes  min fee (stroops)  status
-----------------  ---------  ---------  ----------  -----------  -----------------  ------
counter.increment    346,659          -           0           80             23,821      ok
```

`mem bytes` is `-` because the RPC did not report memory. Your numbers can differ, because they depend on the compiler, the SDK version and the network settings. The fee also moves slightly between runs: a second run of this tutorial gave 23,937 with the same instruction count.

## 6. Make the contract more expensive

This version also stores the time of the last increment, which is a second ledger entry.

```bash
cat > contracts/counter/src/lib.rs <<'EOF'
#![no_std]
use soroban_sdk::{contract, contractimpl, symbol_short, Env, Symbol};

const COUNT: Symbol = symbol_short!("COUNT");
const LAST: Symbol = symbol_short!("LAST");

#[contract]
pub struct Counter;

#[contractimpl]
impl Counter {
    pub fn increment(env: Env) -> u32 {
        let count: u32 = env.storage().persistent().get(&COUNT).unwrap_or(0) + 1;
        env.storage().persistent().set(&COUNT, &count);
        env.storage().persistent().set(&LAST, &env.ledger().timestamp());
        count
    }
}
EOF
```

Build and deploy it as a new contract, then measure the same call there:

```bash
stellar contract build
stellar contract deploy --wasm target/wasm32v1-none/release/counter.wasm --source meter-demo --network testnet > contract-id.txt
TX=$(stellar contract invoke --id "$(cat contract-id.txt)" --source meter-demo --network testnet --build-only -- increment)
echo '{ "network": "testnet", "scenarios": [{ "name": "counter.increment", "transaction": "'"$TX"'" }] }' > meter.scenarios.json
node ../soroban-meter/packages/cli/bin/meter.js run meter.scenarios.json --out head.json
```

## 7. Compare

```bash
node ../soroban-meter/packages/cli/bin/meter.js diff base.json head.json --max-increase 5% --metrics cpuInsns,writeBytes,readWriteEntries,minResourceFee
```

```
scenario                     metric     base     head   change  max increase      status
-----------------  ----------------  -------  -------  -------  ------------  ----------
counter.increment          cpuInsns  346,659  394,077   +13.7%           +5%  regression
counter.increment        writeBytes       80      160  +100.0%           +5%  regression
counter.increment  readWriteEntries        1        2  +100.0%           +5%  regression
counter.increment    minResourceFee   23,821   41,363   +73.6%           +5%  regression
REGRESSION: 4 metric(s) above +5%, 0 failed scenario(s)
```

The exit code is 1, so the same command fails a CI job. One extra stored value raised the minimum resource fee by 74%.

## Compare like with like

The cost of a call depends on what is already stored. Both measurements above used a freshly deployed contract whose counter did not exist yet, so the call had to create it.

To see the difference, one increment was submitted to the first contract and the same transaction was measured again. The minimum resource fee went from 23,821 to 7,703 stroops, with no code change.

So measure the baseline and the new version in the same state: both freshly deployed, or both prepared with the same calls.

## Clean up

```bash
stellar keys rm meter-demo --force
```

The contracts stay on testnet until it is reset. They hold nothing of value.

## Next

- [Keep a baseline in your repository](configuration.md#keeping-a-baseline)
- [Run it in GitHub Actions](module-action.md)
- [What the numbers mean](troubleshooting.md#what-the-numbers-mean)

The commands were run on 2026-12-23 on Windows 11 in Git Bash, with stellar-cli 30.1.0, soroban-sdk 30.1.0, Node 22.17.1 and testnet at protocol 30. They have not been run on Linux or macOS.
