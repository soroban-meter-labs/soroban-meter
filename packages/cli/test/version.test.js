import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { root, run } from './helpers.js';

const read = (...path) => readFileSync(join(root, ...path), 'utf8');

test('every package, the changelog and the install page have the same version', async () => {
  const { version } = JSON.parse(read('package.json'));
  for (const name of readdirSync(join(root, 'packages'))) {
    const manifest = JSON.parse(read('packages', name, 'package.json'));
    assert.equal(manifest.version, version, name);
    for (const [dependency, wanted] of Object.entries(manifest.dependencies ?? {})) {
      assert.equal(wanted, version, `${name} needs ${dependency}`);
    }
  }
  assert.equal((await run(['--version'])).out, `${version}\n`);
  assert.equal(read('CHANGELOG.md').match(/^## \[(\d[^\]]*)\]/m)[1], version);
  assert.match(read('docs', 'install.md'), new RegExp(`--branch v${version.replaceAll('.', '\\.')} `));
  assert.match(read('docs', 'module-action.md'), new RegExp(`packages/action@v${version.replaceAll('.', '\\.')}\\s`));
});
