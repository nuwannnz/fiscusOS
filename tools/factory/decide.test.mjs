import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SAMPLE_SPEC } from './constants/sample-spec.mjs';
import { decide } from './helpers/decide.mjs';

const story = (number, changes = {}) => ({
  number,
  title: `E0-${number}. Story`,
  body: SAMPLE_SPEC,
  isOpen: true,
  isApproved: true,
  isByOwner: true,
  hasGo: number === 1,
  isBuilding: false,
  isStopped: false,
  openBlockers: [],
  ...changes,
});

test('ignores a milestone without the go label', () => {
  assert.equal(decide([story(1, { hasGo: false })]).action, 'ignore');
});

test('can check a milestone before it has the go label', () => {
  assert.equal(decide([story(1, { hasGo: false })], { needsGo: false }).action, 'start');
});

test('starts the first story in story order, not issue order', () => {
  const stories = [story(30, { title: 'E0-10. Ten' }), story(20, { title: 'E0-2. Two' }), story(1, { isOpen: false })];
  assert.equal(decide(stories).story.number, 20);
});

test('skips a story with an open blocker', () => {
  assert.equal(decide([story(1, { openBlockers: [2] }), story(2)]).story.number, 2);
});

test('waits while a story is building or stopped', () => {
  assert.equal(decide([story(1, { isBuilding: true }), story(2)]).action, 'wait');
  assert.equal(decide([story(1, { isStopped: true }), story(2)]).action, 'wait');
});

test('keeps going after the story with the go label has closed', () => {
  const decision = decide([story(1, { isOpen: false, isBuilding: true }), story(2)]);
  assert.equal(decision.story.number, 2);
});

test('reports a finished milestone', () => {
  assert.equal(decide([story(1, { isOpen: false })]).action, 'complete');
});

test('refuses a milestone without stories', () => {
  const decision = decide([], { needsGo: false });
  assert.equal(decision.action, 'refuse');
  assert.match(decision.problems.join(), /no stories/);
});

const refusals = {
  'a story without approval': [{ isApproved: false }, /#2: not approved/],
  'a story written by someone else': [{ isByOwner: false }, /#2: not written by the repository owner/],
  'an empty section': [{ body: SAMPLE_SPEC.replace('Works.', '') }, /#2: "Goal" is missing or empty/],
  'an issue without text': [{ body: null }, /#2: "Goal" is missing or empty/],
  'a story without a plan': [{ body: SAMPLE_SPEC.replace('## Plan', '## Notes') }, /#2: "Plan" is missing or empty/],
  'a plan over the line limit': [{ body: SAMPLE_SPEC.replace('| 30 |', '| 221 |') }, /#2: the plan changes 251 lines, over the limit of 250/],
  'an open question': [{ body: SAMPLE_SPEC.replace('None.', 'Which?') }, /#2: has open questions/],
  'a proposal marker': [{ body: `${SAMPLE_SPEC}**[P]**` }, /#2: has a \[P\] marker/],
  'a title without a story ID': [{ title: 'Something' }, /#2: the title must start with a story ID/],
};
for (const [name, [changes, expected]] of Object.entries(refusals)) {
  test(`refuses ${name}, even if another story could start`, () => {
    const decision = decide([story(1), story(2, changes)]);
    assert.equal(decision.action, 'refuse');
    assert.match(decision.problems.join('\n'), expected);
  });
}

test('accepts Windows line endings, which GitHub uses for edited issues', () => {
  assert.equal(decide([story(1, { body: SAMPLE_SPEC.replaceAll('\n', '\r\n') })]).action, 'start');
});

test('does not recheck stories that have closed', () => {
  assert.equal(decide([story(1), story(2, { isOpen: false, isApproved: false, body: '' })]).action, 'start');
});

test('refuses when every remaining story is waiting', () => {
  const decision = decide([story(1, { openBlockers: [2] }), story(2, { openBlockers: [1] })]);
  assert.equal(decision.action, 'refuse');
  assert.match(decision.problems.join('\n'), /#1 waits for #2/);
});
