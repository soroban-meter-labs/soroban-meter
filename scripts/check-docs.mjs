// Docs check: every package has docs/module-<name>.md and relative Markdown links and heading anchors resolve.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const problems = [];

for (const name of readdirSync('packages')) {
  if (!statSync(join('packages', name)).isDirectory()) continue;
  if (!existsSync(join('docs', `module-${name}.md`))) problems.push(`missing docs/module-${name}.md`);
}

function stripInlineMarkdown(text) {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/<[^>]+>/g, '');
}

function githubSlug(heading) {
  return stripInlineMarkdown(heading)
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/ /g, '-');
}

const headingCache = new Map();

function getHeadings(absPath) {
  if (headingCache.has(absPath)) return headingCache.get(absPath);
  const anchors = new Set();
  const counts = new Map();
  const lines = readFileSync(absPath, 'utf8').split(/\r?\n/);
  let fence = null;

  for (const line of lines) {
    const trimmed = line.trimStart();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!fence) {
        fence = marker;
      } else if (marker[0] === fence[0] && marker.length >= fence.length) {
        // A shorter fence inside a longer one is only text.
        fence = null;
      }
      continue;
    }
    if (fence) continue;

    const headingMatch = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
    if (!headingMatch) continue;

    const base = githubSlug(headingMatch[1]);
    if (!base) continue;
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    anchors.add(seen === 0 ? base : `${base}-${seen}`);
  }

  headingCache.set(absPath, anchors);
  return anchors;
}

const markdownFiles = ['README.md', 'CONTRIBUTING.md', 'ISSUES.md', 'ROADMAP.md', 'examples/payout/README.md', ...readdirSync('docs').map((f) => join('docs', f))].filter(
  (f) => f.endsWith('.md') && existsSync(f),
);

for (const file of markdownFiles) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const raw = match[1];
    if (/^[a-z]+:/i.test(raw)) continue;
    const hashIdx = raw.indexOf('#');
    const target = hashIdx === -1 ? raw : raw.slice(0, hashIdx);
    const anchor = hashIdx === -1 ? '' : raw.slice(hashIdx + 1);
    if (target === '' && anchor === '') continue;

    const resolvedTarget = target === '' ? resolve(file) : resolve(dirname(file), target);
    if (!existsSync(resolvedTarget)) {
      problems.push(`${file}: broken link ${raw}`);
      continue;
    }
    if (anchor !== '' && resolvedTarget.endsWith('.md')) {
      const headings = getHeadings(resolvedTarget);
      if (!headings.has(anchor)) {
        problems.push(`${file}: broken heading link ${raw}`);
      }
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`docs ok (${markdownFiles.length} files checked)`);
