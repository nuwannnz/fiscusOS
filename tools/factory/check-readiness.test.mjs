import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./check-readiness.mjs', import.meta.url));
let repository;

const git = (...args) => execFileSync('git', args, { cwd: repository, stdio: 'pipe' });
const commit = (message) => {
  git('add', '-A');
  git('commit', '--allow-empty', '-m', message);
};
const writeSpec = (story, { status = 'approved', dependsOn = '', questions = 'None.', goal = 'Works.' } = {}) =>
  writeFileSync(
    join(repository, `docs/specs/${story}.md`),
    `---\nstory: ${story}\ntitle: Sample\nstatus: ${status}\ndepends_on: [${dependsOn}]\n---\n\n` +
      `## Goal\n\n${goal}\n\n## Scope\n\nAll.\n\n## Acceptance criteria\n\n1. Passes.\n\n` +
      `## Tests\n\n- one\n\n## Open questions\n\n${questions}\n`,
  );
const check = (...args) => {
  const { status, stdout, stderr } = spawnSync('node', [script, ...args], { cwd: repository, encoding: 'utf8' });
  return { status, output: stdout + stderr };
};
const checkEpic = () => {
  commit('docs: update specs');
  return check('0', '--ref', 'develop');
};

beforeEach(() => {
  repository = mkdtempSync(join(tmpdir(), 'readiness-'));
  git('init', '--initial-branch=develop');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  git('config', 'commit.gpgsign', 'false');
  mkdirSync(join(repository, 'docs/epics'), { recursive: true });
  mkdirSync(join(repository, 'docs/specs'));
  writeFileSync(
    join(repository, 'docs/epics/epic-0-sample.md'),
    '| **E0-1. First** | Yes |\n| **E0-2. Second** | Yes |\n| **E0-10. Tenth** | Yes |\n',
  );
  writeSpec('E0-1');
  writeSpec('E0-2', { dependsOn: 'E0-1' });
  writeSpec('E0-10', { dependsOn: 'E0-1' });
});
afterEach(() => rmSync(repository, { recursive: true, force: true }));

test('passes and names the first story when every spec is approved', () => {
  const { status, output } = checkEpic();
  assert.equal(status, 0, output);
  assert.match(output, /^Next story: E0-1$/m);
});

test('moves on in story order once dependencies have merged', () => {
  commit('feat: add first\n\nStory: E0-1');
  assert.match(checkEpic().output, /^Next story: E0-2$/m);
});

test('does not count a story that is only mentioned in a commit', () => {
  commit('docs: discuss Story: E0-1 in a sentence');
  assert.match(checkEpic().output, /^Next story: E0-1$/m);
});

test('reports when every story has merged', () => {
  commit('feat: add all\n\nStory: E0-1\nStory: E0-2\nStory: E0-10');
  const { status, output } = checkEpic();
  assert.equal(status, 0);
  assert.match(output, /Every story in epic 0 has merged/);
});

const refusals = {
  'a missing spec': [() => rmSync(join(repository, 'docs/specs/E0-2.md')), /E0-2: no spec/],
  'a draft spec': [() => writeSpec('E0-2', { status: 'draft' }), /E0-2: status is "draft"/],
  'an empty section': [() => writeSpec('E0-2', { goal: '' }), /E0-2: "Goal" is missing or empty/],
  'an open question': [() => writeSpec('E0-2', { questions: 'Which one?' }), /E0-2: has open questions/],
  'a proposal marker': [() => writeSpec('E0-2', { goal: 'Works **[P]**' }), /E0-2: has a \[P\] marker/],
  'an unknown dependency': [() => writeSpec('E0-2', { dependsOn: 'E0-99' }), /E0-2: depends on unknown story E0-99/],
  'a circular dependency': [() => writeSpec('E0-1', { dependsOn: 'E0-2' }), /circular dependency/],
  'a spec for another story': [
    () => writeFileSync(join(repository, 'docs/specs/E0-2.md'), '---\nstory: E0-3\n---\n'),
    /E0-2: header names story "E0-3"/,
  ],
};
for (const [name, [arrange, expected]] of Object.entries(refusals)) {
  test(`refuses ${name}`, () => {
    arrange();
    const { status, output } = checkEpic();
    assert.equal(status, 1);
    assert.match(output, expected);
    assert.doesNotMatch(output, /Next story/);
  });
}

test('lists every problem at once', () => {
  writeSpec('E0-1', { status: 'draft' });
  writeSpec('E0-10', { status: 'draft' });
  const { output } = checkEpic();
  assert.match(output, /E0-1: status/);
  assert.match(output, /E0-10: status/);
});

test('ignores changes that are not committed', () => {
  commit('docs: approve specs');
  writeSpec('E0-1', { status: 'draft' });
  assert.equal(check('0', '--ref', 'develop').status, 0);
});

test('refuses an unknown epic, a missing epic number and an unknown branch', () => {
  commit('docs: approve specs');
  assert.equal(check('9', '--ref', 'develop').status, 1);
  assert.equal(check().status, 1);
  assert.equal(check('0', '--ref', 'missing').status, 1);
});

test('refuses when GitHub cannot be reached', () => {
  commit('docs: approve specs');
  assert.equal(check('0').status, 1);
});
