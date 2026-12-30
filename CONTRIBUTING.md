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

The project has one maintainer, [@frankrichard99](https://github.com/frankrichard99), who reviews and merges every pull request. The aim is a first reply within 24 to 48 hours and a review of a ready pull request within 24 to 48 hours. Please respond to review comments promptly.

By contributing you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).
