import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { okFetch, run, tempDirWith } from './helpers.js';

const scenarios = [{ name: 'a', transaction: 'AAAA' }];

test('run never writes or prints a key from the RPC URL', async () => {
  const dir = tempDirWith({ 's.json': { rpcUrl: 'https://rpc.example/v1/SECRETKEY', scenarios } });
  const { code, out, err } = await run(['run', 's.json', '--json'], { cwd: dir, fetchImpl: okFetch });
  assert.equal(code, 0);
  const saved = readFileSync(join(dir, 'meter-report.json'), 'utf8');
  assert.equal(JSON.parse(saved).rpcUrl, 'https://rpc.example/***');
  assert.doesNotMatch(saved + out + err, /SECRET/);
});

test('run does not save credentials that fetch repeats in its error', async () => {
  const dir = tempDirWith({ 's.json': { rpcUrl: 'https://user:SECRETPW@rpc.example/SECRETKEY', scenarios } });
  const { code, out, err } = await run(['run', 's.json'], { cwd: dir });
  assert.equal(code, 1);
  assert.doesNotMatch(readFileSync(join(dir, 'meter-report.json'), 'utf8') + out + err, /SECRET/);
});
