import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MAX_CHANGED_LINES } from '../pr-checks/constants/pr-checks.mjs';
import { built, correction, passed, plan, plannedFile } from './constants/agent-replies.mjs';

const source = readFileSync(new URL('../../.claude/workflows/build-story.js', import.meta.url), 'utf8');
const AsyncFunction = (async () => {}).constructor;
const runScript = new AsyncFunction('agent', 'args', 'phase', 'log', source.replace('export const meta', 'const meta'));

const finding = (mechanical) => ({ ...passed, findings: [{ problem: 'Wrong', file: 'a.ts', mechanical }] });

const storyArgs = { story: 'E0-1', branch: 'claude/story-e0-1', files: [plannedFile] };

const run = async (replies, args = storyArgs) => {
  const calls = [];
  const agent = async (prompt, options) => {
    calls.push({ prompt, role: options.agentType, model: options.model });
    return replies[calls.length - 1];
  };
  const result = await runScript(agent, args, () => {}, () => {});
  return { result, calls, steps: calls.map(({ role, model }) => `${role}:${model}`) };
};

test('plans and reviews with Opus, and builds with Sonnet', async () => {
  const { result, steps } = await run([plan, built, passed]);
  assert.equal(result.status, 'ready');
  assert.deepEqual(steps, ['planner:opus', 'builder:sonnet', 'reviewer:opus']);
});

test('fixes with Sonnet, then reviews again', async () => {
  const { result, steps } = await run([plan, built, finding(false), built, passed]);
  assert.equal(result.status, 'ready');
  assert.deepEqual(steps.slice(3), ['builder:sonnet', 'reviewer:opus']);
});

test('uses Haiku only when every finding is mechanical', async () => {
  const mixed = { ...passed, findings: [...finding(true).findings, ...finding(false).findings] };
  assert.equal((await run([plan, built, finding(true), built, passed])).steps[3], 'builder:haiku');
  assert.equal((await run([plan, built, mixed, built, passed])).steps[3], 'builder:sonnet');
});

test('stops after two fix rounds', async () => {
  const { result, calls } = await run([plan, built, finding(false), built, finding(false), built, finding(false)]);
  assert.equal(result.status, 'blocked');
  assert.equal(calls.length, 7);
  assert.equal(result.findings.length, 1);
});

test('does not accept a failed check, or a review that ran none', async () => {
  const failed = { ...passed, checks: [{ command: 'pnpm test', exitCode: 1 }] };
  const unchecked = { ...passed, checks: [] };
  for (const review of [failed, unchecked]) {
    const { result, steps } = await run([plan, built, review, built, review, built, review]);
    assert.equal(result.status, 'blocked');
    assert.equal(steps[3], 'builder:sonnet');
  }
});

const expectedFailure = (exitCode) => ({ command: 'pnpm test:integration', exitCode, expectedToFail: true });

test('accepts a check that fails as the spec requires', async () => {
  const review = { ...passed, checks: [...passed.checks, expectedFailure(1)] };
  const { result, calls } = await run([plan, built, review]);
  assert.equal(result.status, 'ready');
  assert.equal(result.fixRounds, 0);
  assert.equal(calls.length, 3);
});

test('does not accept an expected failure that succeeds', async () => {
  const review = { ...passed, checks: [...passed.checks, expectedFailure(0)] };
  const { result, calls } = await run([plan, built, review, built, review, built, review]);
  assert.equal(result.status, 'blocked');
  assert.match(calls[3].prompt, /"command": "pnpm test:integration"/);
});

test('does not accept a review that ran only expected failures', async () => {
  const review = { ...passed, checks: [expectedFailure(1)] };
  const { result, calls } = await run([plan, built, review, built, review, built, review]);
  assert.equal(result.status, 'blocked');
  assert.match(calls[3].prompt, /"failedChecks": \[\]/);
  assert.match(calls[3].prompt, /"noOrdinaryChecksWereRun": true/);
});

test('stops when any agent is blocked or fails', async () => {
  const blocked = { blockedBy: 'The spec is unclear.' };
  for (const replies of [[blocked], [null], [plan, blocked], [plan, null], [plan, built, blocked], [plan, built, null]]) {
    const { result, calls } = await run(replies);
    assert.equal(result.status, 'blocked');
    assert.ok(result.reason);
    assert.equal(calls.length, replies.length);
  }
});

const added = (file, lines) => ({ file, added: lines, deleted: 0 });
const correct = (...corrections) => ({ ...plan, corrections });
const runFiles = (files, replies) => run(replies, { ...storyArgs, files });

test('uses the same limit as the PR size check', () => {
  assert.equal(Number(source.match(/const MAX_CHANGED_LINES = (\d+);/)?.[1]), MAX_CHANGED_LINES);
});

test('reuses the approved plan and its estimate', async () => {
  const { result, calls } = await run([plan, built, passed]);
  assert.equal(result.estimatedLines, 40);
  assert.match(calls[0].prompt, /\.factory\/plan\.md/);
  assert.match(calls[1].prompt, /\.factory\/plan\.md/);
  assert.match(calls[1].prompt, /40 changed lines\. This is an estimate, not a cap\./);
  assert.doesNotMatch(calls[1].prompt, /corrections/);
});

test('gives the builder the corrections, and replaces only the numbers of those files', async () => {
  const files = [plannedFile, added('c.ts', 5)];
  const { result, calls } = await runFiles(files, [correct({ ...correction, added: 50 }), built, passed]);
  assert.equal(result.estimatedLines, 65);
  assert.match(calls[1].prompt, /corrections/);
  assert.match(calls[1].prompt, /Use the new helper/);
  assert.match(calls[1].prompt, /b\.ts was renamed/);
});

test('counts a file that only the corrections add', async () => {
  const { result } = await run([correct({ ...correction, file: 'new.ts' }), built, passed]);
  assert.equal(result.estimatedLines, 80);
});

test('never shows the reviewer the plan, the corrections, the estimate or the builder summary', async () => {
  const { calls } = await run([correct(correction), built, passed]);
  assert.doesNotMatch(calls[2].prompt, /plan|new helper|Added it|estimate|b\.ts|\b40\b/i);
});

test('builds an estimate that is exactly at the limit', async () => {
  const { result } = await runFiles([added('a.ts', 150), added('b.ts', 100)], [plan, built, passed]);
  assert.equal(result.status, 'ready');
  assert.equal(result.estimatedLines, 250);
});

test('stops before building when corrections take it one line over, and returns the files', async () => {
  const files = [added('a.ts', 150), added('b.ts', 100)];
  const { result, calls } = await runFiles(files, [correct({ ...correction, added: 150, deleted: 1 })]);
  assert.equal(result.status, 'blocked');
  assert.match(result.reason, /251.*250/);
  assert.equal(result.estimatedLines, 251);
  assert.equal(result.limit, 250);
  assert.deepEqual(result.files, [{ file: 'a.ts', added: 150, deleted: 1 }, files[1]]);
  assert.equal(calls.length, 1);
});

test('keeps the estimate when the planner blocks', async () => {
  const { result } = await run([{ ...plan, blockedBy: 'The code changed.' }]);
  assert.equal(result.reason, 'Plan: The code changed.');
  assert.deepEqual(result.corrections, []);
  assert.equal(result.estimatedLines, 40);
});

test('refuses to run without a story, a branch and its planned files', async () => {
  const incomplete = [{ story: undefined }, { story: 'latest' }, { branch: undefined }, { files: undefined }, { files: [] }];
  for (const args of [null, ...incomplete.map((missing) => ({ ...storyArgs, ...missing }))]) {
    const { result, calls } = await run([], args);
    assert.equal(result.status, 'blocked');
    assert.equal(calls.length, 0);
  }
});
