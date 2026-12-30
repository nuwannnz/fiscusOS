import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MAX_CHANGED_LINES } from '../pr-checks/constants/pr-checks.mjs';
import { built, passed, plan, planFile } from './constants/agent-replies.mjs';

const source = readFileSync(new URL('../../.claude/workflows/build-story.js', import.meta.url), 'utf8');
const AsyncFunction = (async () => {}).constructor;
const runScript = new AsyncFunction('agent', 'args', 'phase', 'log', source.replace('export const meta', 'const meta'));

const finding = (mechanical) => ({ ...passed, findings: [{ problem: 'Wrong', file: 'a.ts', mechanical }] });

const run = async (replies, args = { story: 'E0-1', branch: 'claude/story-e0-1' }) => {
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

test('never shows the reviewer the plan, the estimate or the builder summary', async () => {
  const { calls } = await run([plan, built, passed]);
  assert.doesNotMatch(calls[2].prompt, /Add it|Added it|estimate|b\.ts|\b40\b/);
});

const sized = (files, approvedLines = 0) => ({ ...plan, files, approvedLines });
const added = (lines) => ({ ...planFile, added: lines, deleted: 0 });

test('uses the same limit as the PR size check', () => {
  assert.equal(Number(source.match(/const MAX_CHANGED_LINES = (\d+);/)?.[1]), MAX_CHANGED_LINES);
});

test('builds an estimate that is exactly at the limit', async () => {
  const { result, calls } = await run([sized([added(600), added(400)]), built, passed]);
  assert.equal(result.status, 'ready');
  assert.equal(result.estimatedLines, 1000);
  assert.match(calls[1].prompt, /1000 changed lines\. This is an estimate, not a cap\./);
});

test('stops before building when the estimate is one line over, and returns the files', async () => {
  const files = [added(600), added(401)];
  const { result, calls } = await run([sized(files)]);
  assert.equal(result.status, 'blocked');
  assert.match(result.reason, /1001.*1000/);
  assert.equal(result.estimatedLines, 1001);
  assert.equal(result.limit, 1000);
  assert.deepEqual(result.files, files);
  assert.equal(calls.length, 1);
});

test('counts deleted lines', async () => {
  const { result } = await run([sized([{ ...planFile, added: 500, deleted: 501 }])]);
  assert.equal(result.status, 'blocked');
  assert.equal(result.estimatedLines, 1001);
});

test('honours a higher limit that the spec approves', async () => {
  assert.equal((await run([sized([added(1500)], 1500), built, passed])).result.status, 'ready');
  const { result } = await run([sized([added(1501)], 1500)]);
  assert.equal(result.status, 'blocked');
  assert.equal(result.limit, 1500);
});

test('does not let a smaller approved limit lower the limit', async () => {
  const { result } = await run([sized([added(1000)], 400), built, passed]);
  assert.equal(result.status, 'ready');
});

test('stops before building when there is no estimate', async () => {
  const { result, calls } = await run([sized([])]);
  assert.equal(result.status, 'blocked');
  assert.match(result.reason, /no size estimate/);
  assert.equal(calls.length, 1);
});

test('keeps the estimate when the planner blocks', async () => {
  const files = [added(1200)];
  const { result } = await run([{ ...sized(files), blockedBy: 'Too big. Split it.' }]);
  assert.equal(result.reason, 'Plan: Too big. Split it.');
  assert.equal(result.estimatedLines, 1200);
  assert.deepEqual(result.files, files);
});

test('refuses to run without a story and branch', async () => {
  for (const args of [null, {}, { story: 'E0-1' }, { story: 'latest', branch: 'x' }]) {
    const { result, calls } = await run([], args);
    assert.equal(result.status, 'blocked');
    assert.equal(calls.length, 0);
  }
});
