import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./use-project-node.sh', import.meta.url));
let folder;
let environmentFile;

const installNode = () => {
  mkdirSync(join(folder, 'bin'));
  writeFileSync(join(folder, 'bin/node'), '#!/bin/bash\necho project-node\n', { mode: 0o755 });
};
const runHook = (extra = {}) =>
  spawnSync('bash', [script], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, CLAUDE_ENV_FILE: environmentFile, PROJECT_NODE: folder, ...extra },
  });

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'project-node-'));
  environmentFile = join(folder, 'environment.sh');
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

test('puts the project Node first in a cloud session', () => {
  installNode();
  assert.equal(runHook({ CLAUDE_CODE_REMOTE: 'true' }).status, 0);
  const command = `source "${environmentFile}" && node`;
  assert.equal(spawnSync('bash', ['-c', command], { encoding: 'utf8' }).stdout, 'project-node\n');
});

test('puts the project Node first in a local factory session', () => {
  installNode();
  runHook({ FACTORY_SESSION: 'true' });
  assert.match(readFileSync(environmentFile, 'utf8'), /^export PATH=/);
});

test('keeps settings already in the environment file', () => {
  installNode();
  writeFileSync(environmentFile, 'export OTHER=1\n');
  runHook({ CLAUDE_CODE_REMOTE: 'true' });
  assert.match(readFileSync(environmentFile, 'utf8'), /^export OTHER=1$/m);
});

test('changes nothing in an ordinary local session', () => {
  installNode();
  assert.equal(runHook().status, 0);
  assert.equal(existsSync(environmentFile), false);
});

test('tells the session when the setup script has not run', () => {
  const { status, stdout } = runHook({ CLAUDE_CODE_REMOTE: 'true' });
  assert.equal(status, 0);
  assert.match(stdout, /cloud-setup\.sh/);
  assert.equal(existsSync(environmentFile), false);
});
