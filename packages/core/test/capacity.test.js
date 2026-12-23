import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLimits, findCapacity } from '../src/index.js';

const limits = { cpuInsns: 1000, readBytes: 100, writeBytes: 100, readWriteEntries: 10, footprintEntries: 12, eventBytes: 50 };
const measured = { cpuInsns: 500, readBytes: 0, writeBytes: 100, readOnlyEntries: 2, readWriteEntries: 10, eventBytes: 50 };

test('a call exactly at the limits is not over them', () => {
  const { rows, exceeded, unchecked } = checkLimits(measured, limits);
  assert.deepEqual(exceeded, []);
  assert.deepEqual(unchecked, []);
  assert.deepEqual(rows.find((row) => row.limit === 'cpuInsns'), { limit: 'cpuInsns', used: 500, max: 1000, pct: 50 });
  assert.equal(rows.find((row) => row.limit === 'footprintEntries').used, 12);
});

test('names every limit that is exceeded', () => {
  const { exceeded } = checkLimits({ ...measured, readWriteEntries: 11, eventBytes: 51 }, limits);
  assert.deepEqual(exceeded.map((row) => row.limit), ['readWriteEntries', 'footprintEntries', 'eventBytes']);
});

test('reports a missing value as unchecked, not as fitting', () => {
  const { rows, unchecked } = checkLimits({ ...measured, eventBytes: null, readOnlyEntries: null }, limits);
  assert.deepEqual(unchecked, ['footprintEntries', 'eventBytes']);
  assert.ok(rows.every((row) => row.limit !== 'eventBytes'));
});

test('finds the exact boundary wherever it is', async () => {
  for (let boundary = 1; boundary < 40; boundary += 1) {
    const found = await findCapacity({ from: 1, to: 40, probe: async (size) => ({ fits: size <= boundary, size }) });
    assert.equal(found.largest, boundary);
    assert.equal(found.smallestFailing, boundary + 1);
    assert.equal(found.atLargest.size, boundary);
    assert.equal(found.atFailing.size, boundary + 1);
    assert.ok(found.probes <= 8, `${found.probes} probes`);
  }
});

test('stops early when nothing or everything fits', async () => {
  const none = await findCapacity({ from: 1, to: 40, probe: async () => ({ fits: false }) });
  assert.deepEqual([none.largest, none.smallestFailing, none.probes], [null, 1, 1]);
  const all = await findCapacity({ from: 1, to: 40, probe: async () => ({ fits: true }) });
  assert.deepEqual([all.largest, all.smallestFailing, all.probes], [40, null, 2]);
  const single = await findCapacity({ from: 5, to: 5, probe: async () => ({ fits: true }) });
  assert.deepEqual([single.largest, single.probes], [5, 1]);
});
