import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { built, passed, plan } from './constants/agent-replies.mjs';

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

test('never shows the reviewer the plan or the builder summary', async () => {
  const { calls } = await run([plan, built, passed]);
  assert.doesNotMatch(calls[2].prompt, /Add it|Added it/);
});

test('refuses to run without a story and branch', async () => {
  for (const args of [null, {}, { story: 'E0-1' }, { story: 'latest', branch: 'x' }]) {
    const { result, calls } = await run([], args);
    assert.equal(result.status, 'blocked');
    assert.equal(calls.length, 0);
  }
});
