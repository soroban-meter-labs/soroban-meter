# FAQ

**Does it send transactions or need my secret key?**
No. soroban-meter only simulates calls and reads network settings. You build the transaction with stellar-cli, which may use an identity stored on your computer; soroban-meter does not read it.

**Does it cost anything?**
Simulating is free on the public testnet RPC. An RPC provider for mainnet may charge you or limit your requests.

**Does it work on mainnet?**
It should, if you pass your provider's URL with `--rpc-url`, but it has not been tested there. All checks so far used testnet.

**How do I install it?**
From a clone of the released version; see [install](install.md). It is not on npm yet. Do not run `npx meter`, which is an unrelated package.

**Do I need to know JavaScript or Rust?**
Not to use it. You need Node 22 to run it and a deployed contract to measure. The contract can be written in any language that compiles for Soroban, because only the deployed contract is called.

**Why did the numbers change when my code did not?**
The simulation depends on ledger state. In one testnet tutorial run, the fee for the same call moved by about 0.5% between runs. That is why `meter diff` has a threshold, which is 5% by default.

**Why is `memBytes` empty?**
The RPC server did not return it. See [what the numbers mean](troubleshooting.md#what-the-numbers-mean).

**My simulation works, so why does the real transaction fail?**
Two common reasons are a network limit that simulation does not check, which [`meter capacity`](capacity.md) looks for, and execution that needs more CPU than was reserved. For the second, add `--instruction-leeway` in stellar-cli.

**Can I use it in GitHub Actions?**
Yes, with the [Action](module-action.md). For another CI system, run the commands and use the [exit codes](configuration.md#exit-codes).

**Is it safe to commit reports?**
Mostly. The path and any credentials in the RPC URL are removed, but the hostname is kept. If your key is in the hostname, do not commit the report. See [configuration](configuration.md#keeping-a-baseline).

**How is it different from Budget Gate and similar tools?**
See the [comparison](comparison.md). For some needs, another tool is the better choice.
