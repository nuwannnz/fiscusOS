import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ALLOWED, BLOCKED } from './constants/exit-codes.mjs';

const script = fileURLToPath(new URL('./guard-edits.mjs', import.meta.url));
const runHook = (input, marker = { CLAUDE_CODE_REMOTE: 'true' }) =>
  spawnSync('node', [script], {
    input: typeof input === 'string' ? input : JSON.stringify(input),
    encoding: 'utf8',
    env: { PATH: process.env.PATH, ...marker },
  });

const cases = [
  ['allows the builder', { agent_id: 'agent-1', agent_type: 'builder' }, ALLOWED],
  ['blocks the main session', {}, BLOCKED],
  ['blocks the planner', { agent_id: 'agent-1', agent_type: 'planner' }, BLOCKED],
  ['blocks the reviewer', { agent_id: 'agent-1', agent_type: 'reviewer' }, BLOCKED],
  ['blocks a main session started as the builder', { agent_type: 'builder' }, BLOCKED],
  ['blocks input it cannot read', 'not json', BLOCKED],
];
for (const [name, input, expected] of cases) {
  test(`${name} in a cloud session`, () => assert.equal(runHook(input).status, expected));
}

test('tells the agent who may edit', () => assert.match(runHook({}).stderr, /only the builder/i));

test('applies to a local factory session', () => {
  const marker = { FACTORY_SESSION: 'true' };
  assert.equal(runHook({}, marker).status, BLOCKED);
  assert.equal(runHook({ agent_id: 'agent-1', agent_type: 'builder' }, marker).status, ALLOWED);
});

test('never blocks an ordinary local session', () => assert.equal(runHook({}, {}).status, ALLOWED));
