// Docs check: every package has docs/module-<name>.md and relative Markdown links resolve.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const problems = [];

for (const name of readdirSync('packages')) {
  if (!statSync(join('packages', name)).isDirectory()) continue;
  if (!existsSync(join('docs', `module-${name}.md`))) problems.push(`missing docs/module-${name}.md`);
}

const markdownFiles = ['README.md', 'CONTRIBUTING.md', 'ISSUES.md', 'ROADMAP.md', 'examples/payout/README.md', ...readdirSync('docs').map((f) => join('docs', f))].filter(
  (f) => f.endsWith('.md') && existsSync(f),
);

for (const file of markdownFiles) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = match[1].split('#')[0];
    if (target === '' || /^[a-z]+:/i.test(target)) continue;
    if (!existsSync(resolve(dirname(file), target))) problems.push(`${file}: broken link ${match[1]}`);
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`docs ok (${markdownFiles.length} files checked)`);
