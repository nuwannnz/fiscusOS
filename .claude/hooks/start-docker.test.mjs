import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { accessSync, constants, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./start-docker.sh', import.meta.url));
let folder;

const stateFile = (name) => join(folder, name);
const install = (name, body) => writeFileSync(stateFile(name), `#!/bin/bash\n${body}\n`, { mode: 0o755 });
const installDockerd = (body) =>
  install('dockerd', `echo $$ > "${folder}/pid"\necho "$DOCKER_BUILDKIT_RUNC_COMMAND" > "${folder}/wrapper"\n${body}`);
const runHook = (extra = { CLAUDE_CODE_REMOTE: 'true' }) =>
  spawnSync('/bin/bash', [script], {
    encoding: 'utf8',
    timeout: 10_000,
    env: {
      PATH: `${folder}:${process.env.PATH}`,
      DOCKERD_LOG: stateFile('dockerd.log'),
      FACTORY_RUNC_WRAPPER: stateFile('wrapper-copy.sh'),
      ...extra,
    },
  });

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'start-docker-'));
  install('docker', `[ -f "${folder}/running" ]`);
  installDockerd(`touch "${folder}/running"\nexec sleep 30`);
});
afterEach(() => {
  if (existsSync(stateFile('pid'))) {
    try {
      process.kill(Number(readFileSync(stateFile('pid'), 'utf8')));
    } catch (error) {
      assert.equal(error.code, 'ESRCH');
    }
  }
  rmSync(folder, { recursive: true, force: true });
});

test('does nothing in a local session or a local factory session', () => {
  for (const environment of [{}, { FACTORY_SESSION: 'true' }]) {
    assert.equal(runHook(environment).status, 0);
    assert.equal(existsSync(stateFile('wrapper')), false);
  }
});

test('starts the daemon with a copy of the wrapper, without holding the session open', () => {
  const { status, stdout, signal } = runHook();
  assert.deepEqual({ status, stdout, signal }, { status: 0, stdout: '', signal: null });
  const wrapper = readFileSync(stateFile('wrapper'), 'utf8').trim();
  assert.equal(wrapper, stateFile('wrapper-copy.sh'));
  accessSync(wrapper, constants.X_OK);
  const source = new URL('../../tools/factory/runc-with-proxy-ca.sh', import.meta.url);
  assert.equal(readFileSync(wrapper, 'utf8'), readFileSync(source, 'utf8'));
});

test('leaves a daemon that already responds alone', () => {
  writeFileSync(stateFile('running'), '');
  assert.equal(runHook().status, 0);
  assert.equal(existsSync(stateFile('wrapper')), false);
});

test('says so and carries on when the daemon stops at once', () => {
  installDockerd('echo broken >&2\nexit 1');
  const { status, stdout } = runHook();
  assert.equal(status, 0);
  assert.match(stdout, /^Docker did not start.*dockerd\.log\n$/);
  assert.equal(readFileSync(stateFile('dockerd.log'), 'utf8'), 'broken\n');
});

test('says so and carries on when the wrapper cannot be copied', () => {
  const { status, stdout } = runHook({ CLAUDE_CODE_REMOTE: 'true', FACTORY_RUNC_WRAPPER: stateFile('missing/copy.sh') });
  assert.equal(status, 0);
  assert.match(stdout, /^Docker did not start.*\n$/);
  assert.equal(existsSync(stateFile('wrapper')), false);
});

test('stops waiting for a daemon that never responds', () => {
  installDockerd('exec sleep 30');
  const { status, stdout } = runHook({ CLAUDE_CODE_REMOTE: 'true', DOCKER_WAIT_SECONDS: '1' });
  assert.equal(status, 0);
  assert.match(stdout, /^Docker did not start/);
});

test('says so and carries on when Docker is not installed', () => {
  const { status, stdout } = runHook({ CLAUDE_CODE_REMOTE: 'true', PATH: stateFile('empty') });
  assert.equal(status, 0);
  assert.match(stdout, /^Docker is not installed.*\n$/);
});
