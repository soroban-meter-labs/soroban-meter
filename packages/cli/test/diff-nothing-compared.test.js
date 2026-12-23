import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { run, tempDirWith } from './helpers.js';

const report = (...names) => ({
  version: 1,
  network: 'testnet',
  scenarios: names.map((name) => ({ name, ok: true, error: null, cpuInsns: 100, minResourceFee: 10 })),
});

function diff(base, head, ...options) {
  const dir = tempDirWith({ 'base.json': base, 'head.json': head });
  return run(['diff', join(dir, 'base.json'), join(dir, 'head.json'), ...options]);
}

test('meter diff fails when the reports have no scenario in common', async () => {
  const text = await diff(report('a', 'b'), report('c'));
  assert.equal(text.code, 1);
  assert.match(text.out, /NOTHING COMPARED: the reports have no scenario in common/);
  assert.doesNotMatch(text.out, /OK:/);

  const markdown = await diff(report('a', 'b'), report('c'), '--markdown');
  assert.equal(markdown.code, 1);
  assert.match(markdown.out, /## soroban-meter: nothing compared/);
});

test('meter diff passes when at least one scenario matches', async () => {
  const { code, out } = await diff(report('a', 'b'), report('a', 'c'));
  assert.equal(code, 0);
  assert.match(out, /OK:/);
});
