import { LABELS } from './constants/factory.mjs';
import { STORY_BRANCH } from './constants/merge.mjs';
import { findHolds } from './helpers/find-holds.mjs';
import { addLabel, closeIssue, comment, continueMilestone, squashMerge } from './helpers/github.mjs';
import { findPull, isCheckRequired, readChangedPaths, readCheckResult, readLinkedStory } from './helpers/pulls.mjs';

const askOwner = ({ number, labels }, reasons) => {
  console.log(`PR ${number} waits for the owner: ${reasons.join('; ')}`);
  if (labels.some(({ name }) => name === LABELS.review)) return;
  comment(number, ['This PR waits for you to merge it:', ...reasons.map((reason) => `- ${reason}`)].join('\n'));
  addLabel(number, LABELS.review);
};

const tryMerge = ({ number, head }) => {
  try {
    squashMerge(number, head.sha);
  } catch (error) {
    return `GitHub refused the merge: ${(error.stderr || error.message).trim()}`;
  }
};

const run = (branch) => {
  if (!STORY_BRANCH.test(branch ?? '')) return console.log('Not a story branch.');
  if (!isCheckRequired()) return console.log('Automatic merging is off until GitHub requires ci on develop.');
  const pull = findPull(branch);
  if (!pull) return console.log('No PR from the factory is ready on this branch.');
  const checkResult = readCheckResult(pull.head.sha);
  if (checkResult === 'unfinished') return console.log('ci has not finished on the latest commit.');

  const story = readLinkedStory(pull.body);
  const holds = findHolds({ branch, story, checkResult, changedPaths: readChangedPaths(pull.number) });
  if (holds.length > 0) return askOwner(pull, holds);
  const refusal = tryMerge(pull);
  if (refusal) return askOwner(pull, [refusal]);

  closeIssue(story.number);
  continueMilestone(story.milestone);
  console.log(`Merged PR ${pull.number} and continued milestone ${story.milestone}`);
};

run(process.argv[2]);
