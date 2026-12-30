# What was tested on testnet

Every result here comes from the Stellar testnet. Nothing was run on mainnet. Testnet is reset from time to time, so the contracts may be gone when you read this.

## A read-only call

`meter run` was tested against the public testnet RPC (`https://soroban-testnet.stellar.org`) with the native XLM contract, `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`. The `balance` call in [`testnet-smoke.scenarios.json`](../testnet-smoke.scenarios.json) was simulated, not submitted. The report is saved as [`testnet-report.json`](../testnet-report.json):

| Metric | Value |
| --- | --- |
| CPU | 141,406 instructions |
| Read | 144 bytes |
| Written | 0 bytes |
| Minimum resource fee | 7,166 stroops |
| Memory | not returned by the RPC, so `memBytes` is `null` |

[What the numbers mean](troubleshooting.md#what-the-numbers-mean) explains why memory can be missing. To repeat the call, see [Development](DEVELOPMENT.md#tests).

## The GitHub Action

The Action was run from a second repository, [action-smoke](https://github.com/soroban-meter-labs/action-smoke), on 2026-12-23. [One job passed against a matching baseline and one failed on a regression, as intended](https://github.com/soroban-meter-labs/action-smoke/actions/runs/51331845335).

That covered one read-only call on a Linux runner. Windows and macOS runners were not tried.

## The largest input that fits

`meter capacity` was compared with real submissions for two contracts. It gave the same boundary both times:

| Contract function | Largest size accepted | Next size, rejected |
| --- | --- | --- |
| Update one ledger entry per account | 200 | 201 |
| Send a token to each recipient | 87 | 88 |

[Capacity testing](capacity.md#why-a-successful-simulation-is-not-enough) has the reasons and the date, and says how much extra CPU the 87-recipient call needed.
