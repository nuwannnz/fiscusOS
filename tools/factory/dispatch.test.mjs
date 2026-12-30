import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SAMPLE_SPEC } from './constants/sample-spec.mjs';

const path = (name) => fileURLToPath(new URL(name, import.meta.url));
let folder;
let server;
let requests;
let routineStatus;
let replies;

const label = (name) => ({ name });
const labelEvent = (name, login = 'owner') => ({ event: 'labeled', label: label(name), actor: { login } });
const issue = (number, ...labels) => ({
  number,
  title: `E0-${number}. Story`,
  body: SAMPLE_SPEC,
  state: 'open',
  user: { login: 'owner' },
  milestone: { number: 7 },
  labels: labels.map(label),
});
const setIssues = (...issues) => {
  replies = { 'issues?milestone=7&state=all&per_page=100': issues };
  for (const current of issues) {
    replies[`issues/${current.number}`] = current;
    replies[`issues/${current.number}/events?per_page=100`] = current.labels.map(({ name }) => labelEvent(name));
    replies[`issues/${current.number}/dependencies/blocked_by?per_page=100`] = [];
  }
};
const run = async (script, args = [], extra = {}) => {
  writeFileSync(join(folder, 'replies.json'), JSON.stringify(replies));
  writeFileSync(join(folder, 'calls.txt'), '');
  const child = spawn(process.execPath, [path(script), ...args], {
    cwd: folder,
    env: {
      PATH: `${folder}:${process.env.PATH}`,
      GITHUB_REPOSITORY: 'owner/project',
      FACTORY_ROUTINE_URL: `http://127.0.0.1:${server.address().port}/fire`,
      FACTORY_ROUTINE_TOKEN: 'secret-token',
      ...extra,
    },
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  const status = await new Promise((resolve) => child.on('close', resolve));
  return { status, output, calls: readFileSync(join(folder, 'calls.txt'), 'utf8') };
};

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'dispatch-'));
  requests = [];
  routineStatus = 200;
  writeFileSync(
    join(folder, 'gh'),
    `#!${process.execPath}
const { appendFileSync, readFileSync } = require('node:fs');
const args = process.argv.slice(2);
if (args.includes('--method')) appendFileSync('calls.txt', JSON.stringify(args) + '\\n');
else {
  const key = args.find((part) => part.startsWith('repos/')).replace('repos/owner/project/', '');
  const reply = JSON.parse(readFileSync('replies.json', 'utf8'))[key];
  if (!reply) { console.error('HTTP 404 ' + key); process.exit(1); }
  console.log(JSON.stringify(args.includes('--slurp') ? [reply] : reply));
}
`,
    { mode: 0o755 },
  );
  server = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => (body += chunk));
    request.on('end', () => {
      requests.push({ body: JSON.parse(body), token: request.headers.authorization });
      response.writeHead(routineStatus, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ claude_code_session_url: 'https://claude.ai/code/session_1' }));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
});
afterEach(() => {
  server.close();
  rmSync(folder, { recursive: true, force: true });
});

test('starts one session, sends only the issue number, and links it on the issue', async () => {
  setIssues(issue(1, 'approved', 'factory: go'), issue(2, 'approved'));
  const { status, output, calls } = await run('./dispatch.mjs', ['7']);
  assert.equal(status, 0, output);
  assert.deepEqual(requests, [{ body: { text: 'issue: 1' }, token: 'Bearer secret-token' }]);
  assert.match(calls, /labels\[\]=factory: building.*issues\/1\/labels/);
  assert.match(calls, /session_1.*issues\/1\/comments/);
  assert.doesNotMatch(output, /secret-token/);
});

test('shows the story as in progress, and leaves pull requests in the milestone alone', async () => {
  setIssues(issue(1, 'approved', 'factory: go'));
  replies['issues?milestone=7&state=all&per_page=100'].push({ ...issue(9), pull_request: {} });
  const { status, output, calls } = await run('./dispatch.mjs', ['7']);
  assert.equal(status, 0, output);
  assert.match(calls, /PATCH.*status=In progress.*issues\/1"/);
});

test('ignores approval and go labels that the owner did not add', async () => {
  setIssues(issue(1, 'approved', 'factory: go'));
  replies['issues/1/events?per_page=100'] = [labelEvent('approved', 'stranger'), labelEvent('factory: go')];
  const refused = await run('./dispatch.mjs', ['7']);
  assert.match(refused.calls, /not approved/);
  replies['issues/1/events?per_page=100'] = [labelEvent('approved'), labelEvent('factory: go', 'stranger')];
  assert.equal((await run('./dispatch.mjs', ['7'])).calls, '');
  assert.equal(requests.length, 0);
});

test('explains a refusal on the issue and removes the go label', async () => {
  setIssues(issue(1, 'approved', 'factory: go'), issue(2));
  const { calls } = await run('./dispatch.mjs', ['7']);
  assert.match(calls, /#2: not approved.*issues\/1\/comments/);
  assert.match(calls, /DELETE.*issues\/1\/labels\/factory%3A%20go/);
  assert.equal(requests.length, 0);
});

test('marks the story as stopped when the session cannot start', async () => {
  routineStatus = 401;
  setIssues(issue(1, 'approved', 'factory: go'));
  const { status, calls } = await run('./dispatch.mjs', ['7']);
  assert.equal(status, 1);
  assert.match(calls, /DELETE.*factory%3A%20building/);
  assert.match(calls, /labels\[\]=factory: stopped.*issues\/1\/labels/);
  assert.match(calls, /401.*issues\/1\/comments/);
});

test('checking changes nothing and names the next story', async () => {
  setIssues(issue(1, 'approved'));
  const { status, output, calls } = await run('./dispatch.mjs', ['7', '--check']);
  assert.equal(status, 0);
  assert.match(output, /^Next issue: 1$/m);
  assert.equal(calls, '');
  setIssues(issue(1));
  assert.equal((await run('./dispatch.mjs', ['7', '--check'])).status, 1);
  assert.equal(requests.length, 0);
});

test('saves an approved spec and names its story and branch', async () => {
  setIssues(issue(1, 'approved'));
  const { status, output } = await run('./fetch-spec.mjs', ['1']);
  assert.equal(status, 0, output);
  assert.match(readFileSync(join(folder, '.factory/spec.md'), 'utf8'), /^# E0-1\. Story\n\n## Goal/);
  assert.match(output, /"story":"E0-1","branch":"claude\/story-e0-1"/);
});

test('refuses to save a spec that is not approved, or an invalid issue number', async () => {
  setIssues(issue(1), { ...issue(2, 'approved'), user: { login: 'stranger' } }, { ...issue(3, 'approved'), state: 'closed' });
  for (const number of ['1', '2', '3']) assert.equal((await run('./fetch-spec.mjs', [number])).status, 1);
  assert.equal((await run('./fetch-spec.mjs', ['1; rm -rf'])).status, 1);
});
