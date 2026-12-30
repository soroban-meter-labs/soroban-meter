# Contributing to soroban-meter

Thanks for helping! This guide gets you from clone to merged PR.

## Setup

You need **Node 22+**. There are no runtime dependencies.

```bash
git clone https://github.com/soroban-meter-labs/soroban-meter
cd soroban-meter
npm install
npm run lint        # syntax check every .js/.mjs file
npm test            # all suites, offline (uses a local mock RPC server)
npm run check:docs  # every module has a docs page, relative links resolve
```

Work on one module with `node --test packages/core/test`. The [development guide](docs/DEVELOPMENT.md) covers setup, common changes and testing, and the [roadmap](ROADMAP.md) says what is planned.

## Where does my change go?

| I want to | Edit | Test | Docs page |
| --- | --- | --- | --- |
| Change how costs are decoded | `packages/core/src/parse.js`, `xdr.js`, `events.js` | `packages/core/test/parse.test.js`, `xdr.test.js`, `events.test.js` | `docs/module-core.md` |
| Change how reports are compared | `packages/core/src/diff.js` | `packages/core/test/diff.test.js` | `docs/module-core.md` |
| Change requests, retries or network presets | `packages/rpc/src/client.js`, `networks.js` | `packages/rpc/test/client.test.js` | `docs/module-rpc.md` |
| Change how a table looks | `packages/report/src/table.js`, `markdown.js` | `packages/report/test/report.test.js` | `docs/module-report.md` |
| Add or change a command or option | `packages/cli/src/commands/`, `packages/cli/src/main.js` | `packages/cli/test/` | `docs/module-cli.md`, `docs/configuration.md` |
| Work on the capacity search | `packages/core/src/capacity.js`, `packages/cli/src/commands/capacity.js` | `capacity.test.js` in both packages | `docs/capacity.md` |
| Change the GitHub Action | `packages/action/action.yml` | `packages/action/test/action.test.js` | `docs/module-action.md` |
| Change the example contract (Rust) | `examples/payout/src/lib.rs` | `examples/payout/src/test.rs` | `examples/payout/README.md` |
| Fix or add documentation | `docs/`, `README.md` | `npm run check:docs` | the page itself |

The [development guide](docs/DEVELOPMENT.md#common-changes) has steps for adding a metric, a command or an output format. If your change affects something in [the guarantees](docs/guarantees.md), update that page too.

## Module map

| Module | Folder | Label |
| --- | --- | --- |
| core | `packages/core` | `module:core` |
| rpc | `packages/rpc` | `module:rpc` |
| report | `packages/report` | `module:report` |
| cli | `packages/cli` | `module:cli` |
| action | `packages/action` | `module:action` |

Modules talk to each other only through their `src/index.js` exports.

## Picking an issue

1. Browse open issues. Labels give the module (`module:*`), effort (`trivial`, `medium`, `high`) and type (`bug`, `enhancement`). `good first issue` marks the easiest starting points. [ISSUES.md](ISSUES.md) lists them all.
2. **Comment on the issue to claim it and wait to be assigned** before you start.
3. If you go quiet for several days the issue may be reassigned. A short update is always welcome.

## Pull requests

- One issue per PR. Put `Closes #N` in the PR description so the issue is linked and closed on merge.
- Some issues overlap (for example the two `meter diff` output issues). If your change touches the same code as another open issue, say so in the PR.
- Add or update tests, run `npm run lint`, `npm test` and `npm run check:docs`, update the docs page of the module you changed, and add a line to `CHANGELOG.md` under `[Unreleased]`.
- Keep the project dependency-free unless the issue says otherwise. Ask in the issue before adding a dependency.
- Keep PRs small and focused, and explain how you verified the change.

Before you open it, check that:

- [ ] the description has `Closes #N`, and the title looks like `fix(rpc): retry after a timeout`
- [ ] a test fails without your change
- [ ] `npm run lint`, `npm test` and `npm run check:docs` pass
- [ ] the docs page and `CHANGELOG.md` say what changed
- [ ] nothing unrelated is in the diff

### After you open it

1. **Checks start.** If it is your first pull request here, the maintainer has to approve the run first. Tests run on Linux and Windows.
2. **A `module:*` label is added** by a scheduled job, which can take a few hours.
3. **The maintainer reviews it**, usually within 24 to 48 hours. If something is missing, you get comments. Push more commits to the same branch.
4. **It is merged when the required checks pass** and the review is done. `Closes #N` then closes the issue.
5. **It ships in the next release.** Until then, it is under `[Unreleased]` in the changelog.

## How we use branches

- **`main` is the only permanent branch.** Every change reaches it through a pull request, and a pull request is merged only when its required checks pass.
- **Work on a short-lived branch**, in your fork, with a name like `fix/short-topic` or `feat/short-topic`. Open the pull request against `main`. There is no `dev` branch.
- **Released versions are tags**, such as `v0.1.0`. They are never moved or deleted. `main` can hold changes that are not released yet, so use a tag if you need a fixed version.
- **A release branch is made only when it is needed.** If an older version needs a fix while `main` already has changes for the next one, the maintainer creates a branch such as `release/0.1` from the last tag of that version. The same fix goes into `main` too.

## How we use AI

- **The maintainer works with Claude Code** on code, docs, reviews and replies. Since 30 December 2026, commits it helped to write carry a `Co-Authored-By: Claude` line. The maintainer is responsible for what is merged.
- **You may use AI too**, if you understand and can explain every line you submit.
- **The same rules apply to every change**, whoever or whatever wrote it: a pull request, tests, and passing checks.

## Reviews

The project has one maintainer, [@frankrichard99](https://github.com/frankrichard99), who decides what is merged. [GOVERNANCE.md](GOVERNANCE.md) says how decisions are made, and [SUPPORT.md](SUPPORT.md) where to ask for help. The aim is a first reply within 24 to 48 hours and a review of a ready pull request within 24 to 48 hours. Please respond to review comments promptly.

By contributing you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).
