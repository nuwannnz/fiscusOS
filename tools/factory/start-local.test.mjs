import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const factoryFolder = fileURLToPath(new URL('.', import.meta.url));
let folder;
let repository;
let bin;

const git = (...args) => execFileSync('git', args, { cwd: repository, encoding: 'utf8', stdio: 'pipe' });
const writeCommand = (name, body) => writeFileSync(join(bin, name), `#!/bin/bash\n${body}\n`, { mode: 0o755 });
const start = (...args) => {
  const { status, stdout, stderr } = spawnSync('bash', ['tools/factory/start-local.sh', ...args], {
    cwd: repository,
    encoding: 'utf8',
    env: { PATH: `${bin}:/usr/bin:/bin`, HOME: folder, PROJECT_NODE: join(folder, 'node') },
  });
  return { status, output: stdout + stderr };
};
const launched = () => existsSync(join(folder, 'launch.txt')) && readFileSync(join(folder, 'launch.txt'), 'utf8');
const remoteBranches = () => git('ls-remote', '--heads', 'origin');

beforeEach(() => {
  folder = realpathSync(mkdtempSync(join(tmpdir(), 'start-local-')));
  repository = join(folder, 'project');
  bin = join(folder, 'node/bin');
  mkdirSync(bin, { recursive: true });
  writeCommand('node', 'echo v26.1.0');
  writeCommand('pnpm', 'echo 12.31.0');
  writeCommand('gh', 'echo ADMIN');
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
  cpSync(factoryFolder, join(repository, 'tools/factory'), { recursive: true });
  git('add', '-A');
  git('commit', '-m', 'chore: start');
  execFileSync('git', ['clone', '--quiet', '--bare', repository, join(folder, 'origin.git')]);
  git('remote', 'add', 'origin', join(folder, 'origin.git'));
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

test('runs the story in its own worktree and leaves the checkout alone', () => {
  writeFileSync(join(repository, 'draft.txt'), 'unfinished work');
  const { status, output } = start('E0-1');
  assert.equal(status, 0, output);
  assert.match(launched(), new RegExp(`^${folder}/project-story-e0-1\n`));
  assert.match(remoteBranches(), /refs\/heads\/claude\/story-e0-1/);
  assert.equal(git('branch', '--show-current'), 'develop\n');
  assert.ok(existsSync(join(repository, 'draft.txt')));
});

test('marks the session, waits for long work, and names the story in the prompt', () => {
  start('E0-1');
  assert.match(launched(), /factory=true wait=0/);
  assert.match(launched(), /Build story E0-1 .*claude\/story-e0-1/);
  assert.doesNotMatch(launched(), /{{|bypassPermissions|dangerously/);
});

const refusals = {
  'an invalid story': [() => {}, 'latest', /story such as E0-1/],
  'a story that already started': [
    () => git('push', 'origin', 'develop:refs/heads/claude/story-e0-1'),
    'E0-1',
    /already started/,
  ],
  'a leftover local branch': [() => git('branch', 'claude/story-e0-1'), 'E0-1', /local branch/],
  'the wrong Node version': [() => writeCommand('node', 'echo v24.0.0'), 'E0-1', /Node 26/],
  'the wrong pnpm version': [() => writeCommand('pnpm', 'echo 8.15.3'), 'E0-1', /pnpm 12\.31\.0/],
  'a GitHub account that cannot open the PR': [() => writeCommand('gh', 'echo READ'), 'E0-1', /GitHub account/],
};
for (const [name, [arrange, story, expected]] of Object.entries(refusals)) {
  test(`refuses ${name}, and changes nothing`, () => {
    arrange();
    const before = remoteBranches();
    const { status, output } = start(story);
    assert.equal(status, 1);
    assert.match(output, expected);
    assert.equal(launched(), false);
    assert.equal(remoteBranches(), before);
  });
}
