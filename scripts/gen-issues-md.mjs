// Generates ISSUES.md from the issues on GitHub, using the gh CLI. Run: npm run issues:md
import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const REPO = 'soroban-meter-labs/soroban-meter';
const EFFORTS = ['trivial', 'medium', 'high'];

const result = spawnSync(
  'gh',
  ['issue', 'list', '--repo', REPO, '--state', 'all', '--limit', '1000', '--json', 'number,title,labels,state,milestone'],
  { encoding: 'utf8' },
);
if (result.status !== 0) {
  console.error(`could not read the issues with gh: ${result.stderr ?? result.error.message}`);
  process.exit(1);
}

const issues = JSON.parse(result.stdout)
  .map((issue) => ({ ...issue, labels: issue.labels.map((label) => label.name) }))
  .sort((a, b) => a.number - b.number);
const open = issues.filter((issue) => issue.state === 'OPEN');
const closed = issues.filter((issue) => issue.state === 'CLOSED');
const link = ({ number, title }) => `[#${number}](https://github.com/${REPO}/issues/${number}) ${title.replace(/[<>]/g, (c) => (c === '<' ? '&lt;' : '&gt;'))}`;
const moduleOf = (issue) => issue.labels.find((label) => label.startsWith('module:')) ?? 'other';

const lines = [
  '# Issues',
  '',
  `${open.length} open and ${closed.length} closed when this file was generated with \`npm run issues:md\`. GitHub has the [current list](https://github.com/${REPO}/issues).`,
  '',
  'Claim an issue by commenting on it and wait to be assigned. See [CONTRIBUTING.md](CONTRIBUTING.md).',
  '',
];

for (const module of [...new Set(open.map(moduleOf))].sort()) {
  lines.push(`## ${module}`, '', '| Issue | Effort | Milestone | Good first issue |', '| --- | --- | --- | --- |');
  const effortOf = (issue) => EFFORTS.findIndex((effort) => issue.labels.includes(effort));
  for (const issue of open.filter((i) => moduleOf(i) === module).sort((a, b) => effortOf(a) - effortOf(b))) {
    const cells = [link(issue).replace(/\|/g, '\\|'), EFFORTS[effortOf(issue)] ?? '', issue.milestone?.title ?? '', issue.labels.includes('good first issue') ? 'yes' : ''];
    lines.push(`| ${cells.join(' | ')} |`);
  }
  lines.push('');
}

lines.push('## Closed', '', ...closed.map((issue) => `- ${link(issue)}`));
writeFileSync('ISSUES.md', `${lines.join('\n').trimEnd()}\n`);
console.log(`wrote ISSUES.md (${open.length} open, ${closed.length} closed)`);
