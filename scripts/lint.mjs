// Dependency-free lint: syntax-check every .js and .mjs file with `node --check`.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const SKIP = new Set(['node_modules', '.git', 'target']);

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (path.endsWith('.js') || path.endsWith('.mjs')) yield path;
  }
}

let failures = 0;
let checked = 0;
for (const file of walk('.')) {
  checked += 1;
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    failures += 1;
    console.error(`${file}\n${result.stderr}`);
  }
}
console.log(`checked ${checked} files, ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
