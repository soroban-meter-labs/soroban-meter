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
2. **Comment on the issue to claim it and wait to be assigned** before you start. If the issue is part of a Drips Wave, also apply through the Drips Wave app.
3. If you go quiet for several days the issue may be reassigned. A short update is always welcome.

## Pull requests

- One issue per PR. Put `Closes #N` in the PR description so the issue is linked and closed on merge.
- Some issues overlap (for example the two `meter diff` output issues). If your change touches the same code as another open issue, say so in the PR.
- Add or update tests, run `npm run lint`, `npm test` and `npm run check:docs`, update the docs page of the module you changed, and add a line to `CHANGELOG.md` under `[Unreleased]`.
- Keep the project dependency-free unless the issue says otherwise. Ask in the issue before adding a dependency.
- Keep PRs small and focused, and explain how you verified the change.
- Write your own code. AI assistance is fine if you understand and can explain every line you submit.

## Reviews

The project has one maintainer, [@frankrichard99](https://github.com/frankrichard99), who reviews and merges every pull request. The aim is a first reply within 3 days and a review of a ready pull request within 5 days. Please respond to review comments promptly.

By contributing you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).
