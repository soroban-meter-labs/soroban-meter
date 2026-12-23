import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { run, tempDirWith, transactionData } from './helpers.js';

// The "transaction" is the size in base64, so the fake RPC can tell which size it was asked about.
const BUILD = "process.stdout.write(Buffer.from('size:' + process.argv[2]).toString('base64'))";
const NETWORK = [
  { contract_compute_v0: { tx_max_instructions: '1000' } },
  { contract_ledger_cost_v0: { tx_max_disk_read_bytes: 1000, tx_max_write_ledger_entries: 200, tx_max_write_bytes: 1000 } },
  { contract_events_v0: { tx_max_contract_events_size_bytes: 1000 } },
  { contract_ledger_cost_ext_v0: { tx_max_footprint_entries: 400 } },
];

/** A network where a call of size n uses n * cpuPerUnit instructions, and simulation fails above failAbove. */
function fakeRpc({ cpuPerUnit = 10, failAbove = Infinity, status = 200, events = [] } = {}) {
  return async (_url, init) => {
    const { method, params } = JSON.parse(init.body);
    let result;
    if (method === 'getLedgerEntries') {
      result = { latestLedger: 7, entries: NETWORK.map((config_setting) => ({ dataJson: { config_setting } })) };
    } else {
      if (status !== 200) return { status, ok: false, text: async () => '' };
      const size = Number(Buffer.from(params.transaction, 'base64').toString().split(':')[1]);
      result = size > failAbove
        ? { error: 'HostError: too big' }
        : { transactionData: transactionData(size * cpuPerUnit, 0, 0), events, latestLedger: 7 };
    }
    return { status: 200, ok: true, text: async () => JSON.stringify({ result }) };
  };
}

const entry = (extra = {}) => ({ name: 'pay', to: 300, build: [process.execPath, 'build.cjs', '{size}'], ...extra });

function capacity(entries, { rpc, args = [], build = BUILD } = {}) {
  const dir = tempDirWith({ 'c.json': { capacity: entries }, 'build.cjs': build });
  return run(['capacity', 'c.json', ...args], { cwd: dir, fetchImpl: fakeRpc(rpc) }).then((result) => ({ ...result, dir }));
}

test('finds the largest size within a network limit and names the limit', async () => {
  const { code, out, err } = await capacity([entry()]);
  assert.equal(code, 0);
  assert.match(out, /fits up to 100 \(searched 1 to 300/);
  assert.match(out, /101 does not fit: cpuInsns 1,010 is over the limit of 1,000/);
  assert.match(out, /warning: CPU is close to the limit/);
  assert.match(err, /pay: 1 fits/);
});

test('treats a failed simulation as not fitting and shows its error', async () => {
  const { code, out } = await capacity([entry()], { rpc: { cpuPerUnit: 1, failAbove: 42 } });
  assert.equal(code, 0);
  assert.match(out, /fits up to 42 /);
  assert.match(out, /43 does not fit: simulation failed: HostError: too big/);
});

test('atLeast decides the exit code', async () => {
  assert.equal((await capacity([entry({ atLeast: 100 })])).code, 0);
  const small = await capacity([entry({ atLeast: 101 })]);
  assert.equal(small.code, 1);
  assert.match(small.out, /TOO SMALL: must fit at least 101/);
});

test('exits 1 when even the smallest size does not fit', async () => {
  const { code, out } = await capacity([entry()], { rpc: { failAbove: 0 } });
  assert.equal(code, 1);
  assert.match(out, /does not fit even at 1: simulation failed/);
});

test('says when a limit could not be checked', async () => {
  const { out } = await capacity([entry()], { rpc: { events: null } });
  assert.match(out, /not checked, because the RPC gave no value: eventBytes/);
});

test('--json prints the result for scripts', async () => {
  const { out } = await capacity([entry()], { args: ['--json'] });
  const json = JSON.parse(out);
  assert.equal(json.version, 1);
  assert.equal(json.networkLimits.cpuInsns, 1000);
  assert.equal(json.capacity[0].largest, 100);
  assert.equal(json.capacity[0].smallestFailing, 101);
});

test('an RPC failure stops the search instead of counting as not fitting', async () => {
  const { code, out, err } = await capacity([entry()], { rpc: { status: 400 } });
  assert.equal(code, 3);
  assert.equal(out, '');
  assert.match(err, /HTTP 400/);
});

test('a failing build command is retried, then reported with its own message', async () => {
  const build = "require('fs').appendFileSync('tries', 'x'); console.error('no such contract'); process.exit(1)";
  const { code, err, dir } = await capacity([entry()], { build });
  assert.equal(code, 2);
  assert.match(err, /failed at size 1: no such contract/);
  assert.equal(readFileSync(join(dir, 'tries'), 'utf8'), 'xxx');
});

test('rejects build output that is not only a transaction', async () => {
  const { code, err } = await capacity([entry()], { build: "console.log('Building... done')" });
  assert.equal(code, 2);
  assert.match(err, /did not print only a base64 transaction/);
});

test('build arguments are not run through a shell', async () => {
  const { code, dir } = await capacity([entry({ build: [process.execPath, 'build.cjs', '{size}', '&& echo x > injected', '$(touch injected)'] })]);
  assert.equal(code, 0);
  assert.equal(existsSync(join(dir, 'injected')), false);
});

test('validates the capacity file', async () => {
  const bad = [
    [[], /non-empty array/],
    [[null], /needs a "name"/],
    [[entry(), entry()], /duplicate/],
    [[entry({ to: undefined })], /whole numbers/],
    [[entry({ from: 9, to: 3 })], /"from" not above "to"/],
    [[entry({ atLeast: 301 })], /"atLeast" between/],
    [[entry({ build: 'stellar {size}' })], /an array with a program/],
    [[entry({ build: ['stellar', 'x'] })], /needs \{size\}/],
  ];
  for (const [entries, message] of bad) {
    const { code, err } = await capacity(entries);
    assert.equal(code, 2);
    assert.match(err, message);
  }
});
