import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SAMPLE_SPEC } from '../constants/sample-spec.mjs';

const label = (name) => ({ name });
export const labelEvent = (name, login = 'owner') => ({ event: 'labeled', label: label(name), actor: { login } });

export const issue = (number, ...labels) => ({
  number,
  title: `E0-${number}. Story`,
  body: SAMPLE_SPEC,
  state: 'open',
  user: { login: 'owner' },
  milestone: { number: 7 },
  labels: labels.map(label),
});

export const issueReplies = (...issues) => {
  const replies = { 'issues?milestone=7&state=all&per_page=100': issues };
  for (const current of issues) {
    replies[`issues/${current.number}`] = current;
    replies[`issues/${current.number}/events?per_page=100`] = current.labels.map(({ name }) => labelEvent(name));
    replies[`issues/${current.number}/dependencies/blocked_by?per_page=100`] = [];
  }
  return replies;
};

export const installFakeGitHub = (folder) =>
  writeFileSync(
    join(folder, 'gh'),
    `#!${process.execPath}
const { appendFileSync, readFileSync } = require('node:fs');
const args = process.argv.slice(2);
const key = args.find((part) => part.startsWith('repos/')).replace('repos/owner/project/', '');
const replies = JSON.parse(readFileSync('replies.json', 'utf8'));
if (args.includes('--method')) {
  appendFileSync('calls.txt', JSON.stringify(args) + '\\n');
  if (key === replies.refused) { console.error('gh: Not allowed (HTTP 403)'); process.exit(1); }
} else {
  if (!replies[key]) { console.error('HTTP 404 ' + key); process.exit(1); }
  console.log(JSON.stringify(args.includes('--slurp') ? [replies[key]] : replies[key]));
}
`,
    { mode: 0o755 },
  );

export const runFactoryScript = async (folder, name, { args = [], replies, env = {} }) => {
  writeFileSync(join(folder, 'replies.json'), JSON.stringify(replies));
  writeFileSync(join(folder, 'calls.txt'), '');
  const script = fileURLToPath(new URL(`../${name}`, import.meta.url));
  const child = spawn(process.execPath, [script, ...args], {
    cwd: folder,
    env: { PATH: `${folder}:${process.env.PATH}`, GITHUB_REPOSITORY: 'owner/project', ...env },
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  const status = await new Promise((resolve) => child.on('close', resolve));
  return { status, output, calls: readFileSync(join(folder, 'calls.txt'), 'utf8') };
};
