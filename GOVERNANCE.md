# How decisions are made

soroban-meter has one maintainer, listed in [MAINTAINERS.md](MAINTAINERS.md), who has the final say. This page says how that works, so that nobody has to guess.

## Everyday changes

An issue describes the change, somebody is assigned, and a pull request follows. The maintainer merges it when it does what the issue asks and the required checks pass. The maintainer's own changes also go through a pull request and the same checks.

## Bigger changes

These start as an issue or a [discussion](https://github.com/soroban-meter-labs/soroban-meter/discussions), before any code:

- a runtime dependency
- a change to the report format, or to what an exit code means
- anything the [roadmap](ROADMAP.md#not-planned) lists as not planned
- a change to one of the [design decisions](docs/decisions.md) or the [guarantees](docs/guarantees.md)

Anyone can take part. The maintainer decides, gives the reason in the same place, and records lasting choices in [design decisions](docs/decisions.md).

## If you disagree

Say so in the issue or pull request, with the case that the decision gets wrong. A measurement or a failing test counts for more than an opinion, including the maintainer's.

## Releases

Only the maintainer makes releases. The steps are in the [development guide](docs/DEVELOPMENT.md#releases). Release tags are never moved or deleted.

## More maintainers

There is no fixed number of pull requests to reach. Somebody who has done good work on one package over time, and helped to review others, can be asked to look after that package. The first step is an entry in [CODEOWNERS](.github/CODEOWNERS).

## Changing this page

Through a pull request, like everything else.
