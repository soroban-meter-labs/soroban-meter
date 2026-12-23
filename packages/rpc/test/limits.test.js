import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RpcError, getNetworkLimits } from '../src/index.js';

// Shape and values of a real testnet response on 2026-12-23 (protocol 30), cut to the fields that are read.
const settings = () => ({
  contract_compute_v0: { tx_max_instructions: '400000000' },
  contract_ledger_cost_v0: { tx_max_disk_read_bytes: 200000, tx_max_write_ledger_entries: 200, tx_max_write_bytes: 132096 },
  contract_events_v0: { tx_max_contract_events_size_bytes: 16384 },
  contract_ledger_cost_ext_v0: { tx_max_footprint_entries: 400 },
});

function fakeRpc(values, requests = []) {
  const entries = Object.entries(values).map(([name, value]) => ({ dataJson: { config_setting: { [name]: value } } }));
  return async (_url, init) => {
    requests.push(JSON.parse(init.body));
    return { status: 200, ok: true, text: async () => JSON.stringify({ result: { entries, latestLedger: 6401294 } }) };
  };
}

const read = (fetchImpl) => getNetworkLimits({ rpcUrl: 'https://rpc.example', fetchImpl, retries: 0 });

test('reads the per-transaction limits from the network settings', async () => {
  const requests = [];
  assert.deepEqual(await read(fakeRpc(settings(), requests)), {
    cpuInsns: 400000000,
    readBytes: 200000,
    writeBytes: 132096,
    readWriteEntries: 200,
    footprintEntries: 400,
    eventBytes: 16384,
    latestLedger: 6401294,
  });
  assert.equal(requests[0].method, 'getLedgerEntries');
  assert.equal(requests[0].params.xdrFormat, 'json');
  // LedgerKey CONFIG_SETTING (8), then the setting id.
  assert.deepEqual(
    requests[0].params.keys.map((key) => [Buffer.from(key, 'base64').readUInt32BE(0), Buffer.from(key, 'base64').readUInt32BE(4)]),
    [[8, 1], [8, 2], [8, 4], [8, 15]],
  );
});

test('fails instead of guessing when a limit is missing or not a number', async () => {
  const missing = settings();
  delete missing.contract_events_v0;
  await assert.rejects(read(fakeRpc(missing)), (e) => e instanceof RpcError && /tx_max_contract_events_size_bytes/.test(e.message));

  const invalid = settings();
  invalid.contract_compute_v0.tx_max_instructions = 'lots';
  await assert.rejects(read(fakeRpc(invalid)), /tx_max_instructions/);
});
