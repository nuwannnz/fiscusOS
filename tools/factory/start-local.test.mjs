import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SAMPLE_SPEC } from './constants/sample-spec.mjs';

const toolsFolder = fileURLToPath(new URL('..', import.meta.url));
let folder;
let repository;
let bin;

const git = (...args) => execFileSync('git', args, { cwd: repository, encoding: 'utf8', stdio: 'pipe' });
const writeCommand = (name, body) => writeFileSync(join(bin, name), `#!/bin/bash\n${body}\n`, { mode: 0o755 });
const start = (...args) => {
  const { status, stdout, stderr } = spawnSync('bash', ['tools/factory/start-local.sh', ...args], {
    cwd: repository,
    encoding: 'utf8',
    env: { PATH: `${bin}:/usr/bin:/bin`, HOME: folder, PROJECT_NODE: join(folder, 'node'), GITHUB_REPOSITORY: 'owner/project' },
  });
  return { status, output: stdout + stderr };
};
const stubGitHub = ({ permission = 'ADMIN', labels = ['approved'] } = {}) => {
  const owner = { login: 'owner' };
  const issue = { number: 12, title: 'E0-1. Story', body: SAMPLE_SPEC, state: 'open', user: owner };
  const named = labels.map((name) => ({ name }));
  writeFileSync(join(folder, 'issue.json'), JSON.stringify({ ...issue, labels: named }));
  const events = named.map((label) => ({ event: 'labeled', label, actor: owner }));
  writeFileSync(join(folder, 'events.json'), JSON.stringify([events]));
  writeCommand(
    'gh',
    `case "$*" in
  repo*) echo ${permission} ;;
  *labels*) echo "$*" >> "${folder}/labels.txt" ;;
  *events*) cat "${folder}/events.json" ;;
  *) cat "${folder}/issue.json" ;;
esac`,
  );
};
const launched = () => existsSync(join(folder, 'launch.txt')) && readFileSync(join(folder, 'launch.txt'), 'utf8');
const remoteBranches = () => git('ls-remote', '--heads', 'origin');

beforeEach(() => {
  folder = realpathSync(mkdtempSync(join(tmpdir(), 'start-local-')));
  repository = join(folder, 'project');
  bin = join(folder, 'node/bin');
  mkdirSync(bin, { recursive: true });
  writeCommand('node', `[ "$1" = --version ] && echo v26.1.0 || exec "${process.execPath}" "$@"`);
  writeCommand('pnpm', 'echo 12.31.0');
  stubGitHub();
  writeCommand(
    'claude',
    `{ pwd; echo "factory=$FACTORY_SESSION wait=$CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS"; printf '%s\\n' "$@"; } > "${folder}/launch.txt"`,
  );
  mkdirSync(repository);
  git('init', '--initial-branch=develop');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  git('config', 'commit.gpgsign', 'false');
  mkdirSync(join(repository, 'tools'));
  for (const tool of ['factory', 'pr-checks']) {
    cpSync(join(toolsFolder, tool), join(repository, 'tools', tool), { recursive: true });
  }
  git('add', '-A');
  git('commit', '-m', 'chore: start');
  execFileSync('git', ['clone', '--quiet', '--bare', repository, join(folder, 'origin.git')]);
  git('remote', 'add', 'origin', join(folder, 'origin.git'));
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

test('runs the story in its own worktree and leaves the checkout alone', () => {
  writeFileSync(join(repository, 'draft.txt'), 'unfinished work');
  const { status, output } = start('12');
  assert.equal(status, 0, output);
  assert.match(launched(), new RegExp(`^${folder}/project-story-e0-1\n`));
  assert.match(remoteBranches(), /refs\/heads\/claude\/story-e0-1/);
  assert.equal(git('branch', '--show-current'), 'develop\n');
  assert.ok(existsSync(join(repository, 'draft.txt')));
});

test('marks the session and the issue, waits for long work, and gives the issue number', () => {
  start('12');
  assert.match(launched(), /factory=true wait=0/);
  assert.match(launched(), /^issue: 12$/m);
  assert.match(readFileSync(join(folder, 'labels.txt'), 'utf8'), /issues\/12\/labels.*factory: building/);
  assert.doesNotMatch(launched(), /bypassPermissions|dangerously/);
});

const refusals = {
  'an invalid issue': [() => {}, 'latest', /issue number/],
  'a story that is not approved': [() => stubGitHub({ labels: [] }), '12', /not approved/],
  'a story that already started': [
    () => git('push', 'origin', 'develop:refs/heads/claude/story-e0-1'),
    '12',
    /already started/,
  ],
  'a leftover local branch': [() => git('branch', 'claude/story-e0-1'), '12', /local branch/],
  'the wrong Node version': [() => writeCommand('node', 'echo v24.0.0'), '12', /Node 26/],
  'the wrong pnpm version': [() => writeCommand('pnpm', 'echo 8.15.3'), '12', /pnpm 12\.31\.0/],
  'a GitHub account that cannot open the PR': [() => stubGitHub({ permission: 'READ' }), '12', /GitHub account/],
};
for (const [name, [arrange, issue, expected]] of Object.entries(refusals)) {
  test(`refuses ${name}, and changes nothing`, () => {
    arrange();
    const before = remoteBranches();
    const { status, output } = start(issue);
    assert.equal(status, 1);
    assert.match(output, expected);
    assert.equal(launched(), false);
    assert.equal(remoteBranches(), before);
  });
}
