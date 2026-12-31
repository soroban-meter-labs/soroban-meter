# Development guide

How to work on soroban-meter itself. For claiming issues and pull request rules, see [CONTRIBUTING.md](../CONTRIBUTING.md).

## Set up

You need git and Node 22 or newer. You do not need Rust, stellar-cli or a Stellar account: `npm test` runs offline. Only the example contract in `examples/payout` needs Rust; CI tests it separately.

These commands work in Git Bash on Windows and in a Linux shell:

```bash
git clone https://github.com/soroban-meter-labs/soroban-meter
cd soroban-meter
npm install
npm test
```

`npm install` links the workspace packages to each other. If you skip it, Node reports `Cannot find package '@soroban-meter/core'`.

You can also use the dev container described in [install](install.md#dev-container).

## Checks

Run all three before you open a pull request. CI runs them too.

| Command | What it does |
| --- | --- |
| `npm run lint` | Syntax-checks every `.js` and `.mjs` file |
| `npm test` | Runs every test with Node's built-in runner |
| `npm run check:docs` | Checks that each package has a docs page and that relative links and heading anchors in the README, CONTRIBUTING, ISSUES, ROADMAP and `docs/` point to real files and headings |

Run part of the tests:

```bash
node --test packages/core/test/diff.test.js
node --test --test-name-pattern="regression" packages/core/test/diff.test.js
```

Try the CLI on the sample reports:

```bash
node packages/cli/bin/meter.js show fixtures/sample-report.json
node packages/cli/bin/meter.js diff fixtures/sample-report.json fixtures/sample-report-head.json
```

The second command exits with code 1, because the sample contains a regression.

## Where things are

| Package | Change it when you are working on |
| --- | --- |
| `packages/core` | Decoding, the report format, comparison rules. No I/O. |
| `packages/rpc` | Requests, retries, network presets. The only package that uses the network. |
| `packages/report` | Text and Markdown output. Never reads files. |
| `packages/cli` | Options, files and exit codes |
| `packages/action` | The GitHub Action |

Packages import each other only through `src/index.js`. See [architecture](architecture.md).

## Common changes

**Add a metric**

1. Add its name to `METRICS` in `packages/core/src/report.js`. `meter diff --metrics` accepts it from there.
2. In `packages/core/src/parse.js`, add it to `NO_METRICS`, the `Measurement` typedef and the value returned by `parseSimulation`. Use `null` when the RPC does not provide it.
3. To show it in tables, add a column in `packages/report/src/table.js` and `packages/report/src/markdown.js`.
4. Add tests in `packages/core/test/parse.test.js`, and update `docs/module-core.md` and `docs/configuration.md`.

**Add a command**

1. Create `packages/cli/src/commands/<name>.js` that exports a function taking `(args, io)` and returning an exit code.
2. Register it in `COMMANDS` in `packages/cli/src/main.js` and add it to `HELP`.
3. Throw `UsageError` for bad input, so the exit code is 2.
4. Test it with `run()` from `packages/cli/test/helpers.js`.

**Add an output format**

1. Add a function in `packages/report/src` that takes a report or a diff and returns a string.
2. Export it from `packages/report/src/index.js`, and test it in `packages/report/test`.

## Tests

- Tests must not use the internet. The rpc tests start a local server, and the cli tests pass a fake `fetch`.
- For a bug, write the test first and check that it fails before you fix the code.
- Tests must pass on Windows and Linux. In a pattern that matches a path, write `[\\/]` for the separator.
- Do not assert on line endings.

To try a change against the real network, simulate the read-only call in the repository. It needs no key and sends nothing:

```bash
node packages/cli/bin/meter.js run testnet-smoke.scenarios.json --out meter-report.json
```

`meter-report.json` is ignored by git.

## Dependencies

There are no runtime dependencies, and that is deliberate. Ask in an issue before adding one.

## Releases

The maintainer makes releases. Version numbers follow [Semantic Versioning](https://semver.org/). Before 1.0, a new minor version (0.2.0) may change behaviour, and a patch version (0.1.1) only fixes things. All packages share one version.

1. Move the `[Unreleased]` entries in `CHANGELOG.md` under the new version and date, and update the links at the end of the file.
2. Set the same version in every `package.json`, including the `@soroban-meter/*` versions in the dependencies of `packages/cli/package.json`, then run `npm install` to update the lockfile.
3. Update the version in the README, `docs/install.md`, `docs/module-action.md` and the roadmap.
4. Run all checks and merge.
5. Create the release on GitHub with the tag `vX.Y.Z` on that commit. Never move or reuse a tag.
6. Optional, not done yet: publish to npm. This needs an npm organization named `soroban-meter`. The cli package depends on the other three, so it goes last:

   ```bash
   npm publish -w packages/core -w packages/rpc -w packages/report
   npm publish -w packages/cli
   ```

To check the packages without publishing, run `npm pack` with the same `-w` options and install the resulting files in an empty folder.
