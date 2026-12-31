import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { SAMPLE_BRANCH } from './constants/sample-branch.mjs';
import { installFakeGitHub, issue, issueReplies, runFactoryScript } from './helpers/fake-github.mjs';

let folder;

const pull = (changes = {}) => ({
  number: 50,
  draft: false,
  body: 'Closes #4\n\nWork.',
  user: { login: 'owner' },
  labels: [],
  head: { sha: 'abc', repo: { full_name: 'owner/project' } },
  ...changes,
});
const check = (changes = {}) => ({ name: 'ci', status: 'completed', conclusion: 'success', app: { slug: 'github-actions' }, ...changes });
const setup = ({
  story = issue(4, 'approved', 'factory: building'),
  pulls = [pull()],
  files = [{ filename: 'apps/api/main.ts' }],
  checks = [check()],
  required = ['ci'],
  refused,
} = {}) => ({
  ...issueReplies(story),
  'branches/develop': { protection: { required_status_checks: { contexts: required } } },
  [`pulls?state=open&base=develop&head=owner:${SAMPLE_BRANCH}&per_page=100`]: pulls,
  'pulls/50/files?per_page=100': files,
  'commits/abc/check-runs?check_name=ci&per_page=100': { check_runs: checks },
  refused,
});
const merge = (replies, branch = SAMPLE_BRANCH) => runFactoryScript(folder, 'merge.mjs', { args: [branch], replies: setup(replies) });

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'merge-'));
  installFakeGitHub(folder);
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

test('squash merges the checked commit, closes the story, then starts the next one', async () => {
  const { status, output, calls } = await merge();
  assert.equal(status, 0, output);
  const [merged, closed, continued, ...others] = calls.trim().split('\n');
  assert.match(merged, /PUT.*merge_method=squash.*sha=abc.*pulls\/50\/merge/);
  assert.match(closed, /PATCH.*state=closed.*issues\/4"/);
  assert.match(continued, /POST.*ref=develop.*inputs\[milestone\]=7.*factory\.yml\/dispatches/);
  assert.deepEqual(others, []);
});

test('merges a story from any epic', async () => {
  const branch = 'claude/story-e12-4';
  const replies = {
    ...setup({ story: { ...issue(4, 'approved'), title: 'E12-4. Story' } }),
    [`pulls?state=open&base=develop&head=owner:${branch}&per_page=100`]: [pull()],
  };
  const { status, output, calls } = await runFactoryScript(folder, 'merge.mjs', { args: [branch], replies });
  assert.equal(status, 0, output);
  assert.match(calls, /PUT.*pulls\/50\/merge/);
});

const ignored = {
  'every PR until GitHub requires ci': { required: [] },
  'a draft': { pulls: [pull({ draft: true })] },
  'a branch without an open PR': { pulls: [] },
  'a PR from a fork': { pulls: [pull({ head: { sha: 'abc', repo: { full_name: 'stranger/project' } } })] },
  'a PR by someone else': { pulls: [pull({ user: { login: 'stranger' } })] },
  'a commit whose ci is still running': { checks: [check({ status: 'in_progress', conclusion: null })] },
  'a commit without ci': { checks: [] },
  'a ci result that GitHub Actions did not report': { checks: [check({ app: { slug: 'other' } })] },
};
for (const [name, replies] of Object.entries(ignored)) {
  test(`leaves ${name} alone`, async () => {
    const { status, calls } = await merge(replies);
    assert.equal(status, 0);
    assert.equal(calls, '');
  });
}

test('leaves other branches alone', async () => assert.equal((await merge({}, 'feat/other')).calls, ''));

const held = {
  'a failed ci': [{ checks: [check({ conclusion: 'failure' })] }, /ci did not pass/],
  'a change to the agents': [{ files: [{ filename: '.claude/agents/builder.md' }] }, /changes the factory/],
  'a change to the factory scripts': [{ files: [{ filename: 'tools/factory/merge.mjs' }] }, /changes the factory/],
  'a change to a factory workflow': [{ files: [{ filename: '.github/workflows/factory.yml' }] }, /changes the factory/],
  'a factory file moved away': [
    { files: [{ filename: 'old/hook.mjs', previous_filename: '.claude/hooks/hook.mjs' }] },
    /changes the factory/,
  ],
  'a list of files too long to check': [{ files: Array(3000).fill({ filename: 'a.ts' }) }, /too many files/],
  'a PR that names no story': [{ pulls: [pull({ body: 'Work.' })] }, /does not name its story/],
  'a PR that names another story': [{ pulls: [pull({ body: 'Closes #5' })], story: issue(5, 'approved') }, /does not match/],
  'a story whose approval was withdrawn': [{ story: issue(4, 'factory: building') }, /not approved/],
  'a stopped story': [{ story: issue(4, 'approved', 'factory: stopped') }, /stopped/],
};
for (const [name, [replies, expected]] of Object.entries(held)) {
  test(`asks the owner about ${name}, once`, async () => {
    const pulls = replies.pulls ?? [pull()];
    const attempt = (labels) =>
      merge({ ...replies, pulls: pulls.map((current) => ({ ...current, labels })) });
    const first = await attempt([]);
    assert.equal(first.status, 0, first.output);
    assert.doesNotMatch(first.calls, /\/merge"/);
    assert.match(first.calls, /issues\/50\/labels/);
    assert.match(first.calls, expected);
    assert.equal((await attempt([{ name: 'factory: your review' }])).calls, '');
  });
}

test('asks the owner when GitHub refuses the merge, and does not start the next story', async () => {
  const { calls } = await merge({ refused: 'pulls/50/merge' });
  assert.match(calls, /GitHub refused the merge.*HTTP 403.*issues\/50\/comments/);
  assert.doesNotMatch(calls, /state=closed|dispatches/);
});
