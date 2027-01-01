# Module: rpc

Package `@soroban-meter/rpc` in `packages/rpc`. The only package that uses the network.

## Public API

| Export | Purpose |
| --- | --- |
| `simulateTransaction({ rpcUrl, transaction, instructionLeeway, timeoutMs, retries, retryDelayMs, fetchImpl, random })` | Send one `simulateTransaction` JSON-RPC request and return its `result`. |
| `getNetworkLimits({ rpcUrl, ... })` | Read the network's current per-transaction limits: `cpuInsns`, `readBytes`, `writeBytes`, `readWriteEntries`, `footprintEntries` and `eventBytes`. Throws if the RPC leaves one out. Takes the same timeout and retry options. |
| `RpcError` | Error with `status`, `code` and `retryable`. |
| `NETWORKS` | Network presets (`testnet` has a public RPC URL; `mainnet` does not). |
| `resolveRpcUrl({ network, rpcUrl })` | An explicit URL wins, otherwise the preset, otherwise an error. |
| `redactUrl(url)` | Replace credentials, path, query and fragment with `/***`. Returns a URL without any of those unchanged, and `***` for text that is not a URL. |

## Behaviour

- Defaults: 15 second timeout, 2 retries, 500 ms base delay doubled after each attempt.
- Each delay is multiplied by a random factor between 0.5 and 1.5, so many runs that hit a rate limit together do not all retry at the same moment. `random` (default `Math.random`) is the jitter source; tests inject it to make delays predictable.
- Retried: network errors, timeouts, errors while reading the response body, HTTP 429, HTTP 5xx.
- Not retried: other HTTP errors, JSON-RPC errors, invalid JSON, non-object JSON responses, missing `result`.
- `instructionLeeway` is sent as `resourceConfig.instructionLeeway` only when you set it.
- Error messages leave out the RPC URL's credentials, path and query, including when a server or `fetch` echoes them. Pieces shorter than 6 characters are only removed as part of the whole path or URL.
- `fetchImpl` lets tests inject a fake `fetch`.
- `timeoutMs` must be a positive integer, and `retries` and `retryDelayMs` non-negative integers. Anything else (`NaN`, negative numbers, fractions, strings) throws `TypeError` before any request is sent.
- Network names are matched only against the exported presets; inherited object property names are unknown networks.

## Tests

`node --test packages/rpc/test` starts a local HTTP server; no internet needed.
