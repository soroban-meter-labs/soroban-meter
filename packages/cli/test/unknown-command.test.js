import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers.js';

test('names that every object inherits are unknown commands', async () => {
  for (const name of ['toString', 'constructor', '__proto__']) {
    const { code, out, err } = await run([name]);
    assert.equal(code, 2, name);
    assert.equal(out, '');
    assert.match(err, /unknown command/);
  }
});
