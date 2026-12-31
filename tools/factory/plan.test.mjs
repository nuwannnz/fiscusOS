import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SAMPLE_SPEC } from './constants/sample-spec.mjs';
import { findPlanProblems, readPlannedFiles } from './helpers/plan.mjs';

const FIRST_ROW = '| `a.ts` | Add it | 30 | 10 |';
const withRow = (row) => SAMPLE_SPEC.replace(FIRST_ROW, row);

test('reads the lines of each planned file', () => {
  assert.deepEqual(readPlannedFiles(SAMPLE_SPEC), [
    { file: 'a.ts', added: 30, deleted: 10 },
    { file: 'a.test.ts', added: 20, deleted: 0 },
  ]);
  assert.deepEqual(findPlanProblems(SAMPLE_SPEC), []);
});

test('allows an escaped pipe in a description', () => {
  assert.deepEqual(readPlannedFiles(withRow('| `a.ts` | Accept `a \\| b` | 30 | 10 |'))[0], {
    file: 'a.ts',
    added: 30,
    deleted: 10,
  });
});

test('reads only the table in the plan', () => {
  const table = `| File | Change | Added | Deleted |\n|---|---|---:|---:|\n| \`other.ts\` | No | 900 | 0 |`;
  const text = SAMPLE_SPEC.replace('Works.', `Works.\n\n${table}`);
  assert.equal(readPlannedFiles(text).length, 2);
});

test('accepts a plan at the limit and refuses one line more, counting deleted lines', () => {
  assert.deepEqual(findPlanProblems(withRow('| `a.ts` | Add it | 200 | 30 |')), []);
  assert.match(findPlanProblems(withRow('| `a.ts` | Add it | 200 | 31 |')).join(), /251 lines, over the limit of 250/);
});

const refusals = {
  'a plan without the table': [SAMPLE_SPEC.replace('| File |', '| Path |'), /no table of changed files/],
  'a table without files': [SAMPLE_SPEC.replace(/^\| `.*\n/gm, ''), /no table of changed files/],
  'a row without a number': [withRow('| `a.ts` | Add it | about 30 | 10 |'), /row "`a.ts`"/],
  'a row with a missing cell': [withRow('| `a.ts` | 30 | 10 |'), /row "`a.ts`"/],
  'a total row, which would count lines twice': [withRow('| **Total** | | 30 | 10 |'), /row "\*\*Total\*\*"/],
  'a file listed twice': [withRow('| `a.test.ts` | Again | 30 | 10 |'), /"a.test.ts" is listed twice/],
};
for (const [name, [text, expected]] of Object.entries(refusals)) {
  test(`refuses ${name}`, () => assert.match(findPlanProblems(text).join('\n'), expected));
}

const script = fileURLToPath(new URL('./check-story.mjs', import.meta.url));
const check = (context, text) => {
  const folder = mkdtempSync(join(tmpdir(), 'check-story-'));
  context.after(() => rmSync(folder, { recursive: true, force: true }));
  writeFileSync(join(folder, 'story.md'), text);
  return spawnSync(process.execPath, [script, join(folder, 'story.md')], { encoding: 'utf8' });
};

test('checks the text of a story before it is published', (context) => {
  const valid = check(context, SAMPLE_SPEC);
  assert.equal(valid.status, 0, valid.stderr);
  assert.match(valid.stdout, /60 changed lines in 2 files/);
  const invalid = check(context, withRow('| `a.ts` | Add it | 300 | 0 |').replace('Works.', ''));
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /over the limit of 250/);
  assert.match(invalid.stderr, /"Goal" is missing or empty/);
});

test('allows open questions in a draft, but says that they block approval', (context) => {
  const { status, stdout } = check(context, SAMPLE_SPEC.replace('None.', 'Which?'));
  assert.equal(status, 0);
  assert.match(stdout, /open questions/);
});
