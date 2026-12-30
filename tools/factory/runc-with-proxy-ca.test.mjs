import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { OCI_STEP } from './constants/oci-step.mjs';

const script = fileURLToPath(new URL('./runc-with-proxy-ca.sh', import.meta.url));
let folder;
let bundle;
let config;

const runWrapper = (...args) =>
  spawnSync(script, args, {
    encoding: 'utf8',
    env: { PATH: `${folder}:${process.env.PATH}`, FACTORY_CA_BUNDLE: bundle },
  });
const readConfig = () => JSON.parse(readFileSync(config, 'utf8'));

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'runc-wrapper-'));
  bundle = join(folder, 'ca-bundle.crt');
  config = join(folder, 'config.json');
  writeFileSync(join(folder, 'runc'), '#!/bin/bash\nprintf "%s\\n" "$@"\n', { mode: 0o755 });
  writeFileSync(bundle, 'certificate\n');
  writeFileSync(config, JSON.stringify(OCI_STEP));
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

test('mounts the bundle read-only under /dev and keeps what was there', () => {
  assert.equal(runWrapper('run', '--bundle', folder, 'step').status, 0);
  const { mounts, process: step } = readConfig();
  assert.deepEqual(mounts, [
    ...OCI_STEP.mounts,
    { destination: '/dev/factory-ca.crt', type: 'bind', source: bundle, options: ['bind', 'ro'] },
  ]);
  assert.deepEqual(step.env, [
    'PATH=/usr/bin',
    'NODE_EXTRA_CA_CERTS=/dev/factory-ca.crt',
    'SSL_CERT_FILE=/dev/factory-ca.crt',
    'CURL_CA_BUNDLE=/dev/factory-ca.crt',
  ]);
  assert.deepEqual(step.args, OCI_STEP.process.args);
});

test('passes the arguments on to runc unchanged', () => {
  const args = ['--log', '/a path/log.json', 'run', '-b', folder, 'step'];
  assert.equal(runWrapper(...args).stdout, `${args.join('\n')}\n`);
});

test('leaves the step alone when there is no bundle of certificates', () => {
  rmSync(bundle);
  assert.equal(runWrapper('run', '--bundle', folder, 'step').stdout, `run\n--bundle\n${folder}\nstep\n`);
  assert.deepEqual(readConfig(), OCI_STEP);
});

test('passes through runc commands that have no --bundle', () => {
  const { status, stdout } = runWrapper('delete', 'step');
  assert.equal(status, 0);
  assert.equal(stdout, 'delete\nstep\n');
  assert.deepEqual(readConfig(), OCI_STEP);
});
