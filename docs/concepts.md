# Concepts

What soroban-meter measures, and the words used in these docs. For where each number comes from and how far to trust it, see [what the numbers mean](troubleshooting.md#what-the-numbers-mean).

## The idea

A Soroban transaction must say in advance which resources it needs. An RPC server works this out by **simulating** the call: it runs the call against current ledger state without changing anything, and returns the resources to reserve and the fee.

soroban-meter saves those numbers and answers two questions:

| Question | Command |
| --- | --- |
| Did my change make a call more expensive? | `meter run`, then `meter diff` |
| How large can the input get before the call no longer fits? | [`meter capacity`](capacity.md) |

## What is measured

| Metric | Meaning |
| --- | --- |
| `cpuInsns` | CPU instructions to reserve |
| `memBytes` | Memory used. Often `null`, because the RPC does not have to return it. |
| `readBytes` | Bytes read from disk |
| `writeBytes` | Bytes written to the ledger |
| `readOnlyEntries` | Ledger entries the call may only read |
| `readWriteEntries` | Ledger entries the call may change |
| `eventBytes` | Size of the events the call emits, plus its return value |
| `minResourceFee` | Smallest resource fee, in stroops |

## Cost and limits are different problems

A **cost increase** makes a call more expensive but it still works. `meter diff` finds those by comparing two reports with a threshold.

A **limit** is a hard stop: the network rejects a transaction that goes over it. A call can be cheap and still hit one. In the [payout example](../examples/payout/README.md), the largest payout that fits uses about 6% of the CPU limit and 99.9% of the event size limit.

A simulation that succeeds does not prove that a call is within every limit. `meter capacity` compares the numbers with the network's current limits for that reason.

## Glossary

- **Baseline:** a report you compare against, usually made on `main` and committed.
- **Contract event:** data a contract publishes during a call, for example for each token transfer.
- **Footprint:** the list of ledger entries a transaction may read or write.
- **Instruction leeway:** extra CPU instructions added to the simulated amount, in case execution needs more.
- **Ledger entry:** one stored item on the network, such as an account, a contract's stored value or its code.
- **Regression:** a metric that went up by more than the threshold.
- **Report:** the JSON file written by `meter run`.
- **RPC:** the server soroban-meter asks to simulate a call.
- **Scenario:** one named call to measure.
- **Stroop:** the smallest unit of XLM. 1 XLM is 10,000,000 stroops.
- **Transaction envelope:** a transaction in the base64 form that stellar-cli prints with `--build-only`.
