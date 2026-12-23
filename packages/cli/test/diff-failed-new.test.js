import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { run, tempDirWith } from './helpers.js';

const report = (...scenarios) => ({ version: 1, network: 'testnet', scenarios });
const ok = { name: 'a', ok: true, error: null, cpuInsns: 100, minResourceFee: 10 };
const failedNew = { name: 'new', ok: false, error: 'boom', cpuInsns: null, minResourceFee: null };

test('meter diff exits 1 when a scenario missing from the baseline failed in head', async () => {
  const dir = tempDirWith({ 'base.json': report(ok), 'head.json': report(ok, failedNew) });
  const files = [join(dir, 'base.json'), join(dir, 'head.json')];

  const text = await run(['diff', ...files]);
  assert.equal(text.code, 1);
  assert.match(text.out, /FAILED {2}new: boom/);
  assert.match(text.out, /1 failed scenario/);

  const markdown = await run(['diff', ...files, '--markdown']);
  assert.equal(markdown.code, 1);
  assert.match(markdown.out, /regressions found/);
  assert.match(markdown.out, /- new: boom/);
});
