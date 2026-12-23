# Install

soroban-meter needs **Node 22 or newer** and has no runtime dependencies.

## From source

```bash
git clone --branch v0.1.0 https://github.com/soroban-meter-labs/soroban-meter
cd soroban-meter
npm install
node packages/cli/bin/meter.js --version
```

`npm install` links the workspace packages together; it downloads nothing else.

`--branch v0.1.0` gives you the released version, and git then says you are in a "detached HEAD" state, which is fine for using the tool. Leave the option out to get the newest changes, or to [contribute](../CONTRIBUTING.md). Releases are listed in the [changelog](../CHANGELOG.md).

To use it from another folder, such as your contract's, give the path to the clone:

```bash
node ../soroban-meter/packages/cli/bin/meter.js run meter.scenarios.json
```

Where these docs write `meter ...`, run `node <path to your clone>/packages/cli/bin/meter.js ...`.

**Do not run `npx meter`.** soroban-meter is not published to npm yet, and the npm package named `meter` is an unrelated project.

## What you also need to measure a real contract

- [stellar-cli](https://developers.stellar.org/docs/tools/cli/stellar-cli) to build the transaction for each call (`stellar contract invoke ... --build-only`).
- A deployed contract and a Soroban RPC endpoint. Testnet has a built-in default; mainnet needs an RPC provider URL.

You do **not** need either to try the demo: `npm run demo` uses committed sample data.

## Dev container

Open the repo in a GitHub Codespace or VS Code "Reopen in Container". It installs and tests automatically.
