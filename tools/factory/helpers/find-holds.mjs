import { FACTORY_PATHS, MAX_LISTED_FILES, PILOT_EPIC } from '../constants/merge.mjs';
import { branchName, findSpecProblems, storyId, storyOrder } from './spec.mjs';

const isFactoryPath = (path) => FACTORY_PATHS.some((prefix) => path.startsWith(prefix));

const findStoryHolds = (story, branch) => {
  if (!story) return ['it does not name its story'];
  const id = storyId(story.title);
  if (!id || branchName(id) !== branch) return ['its branch does not match the story it names'];
  return [
    ...findSpecProblems(story).map((problem) => `the story has a problem: ${problem}`),
    story.isStopped && 'the story is stopped',
    storyOrder(story.title)[0] !== PILOT_EPIC && `only Epic ${PILOT_EPIC} merges by itself`,
  ];
};

export const findHolds = ({ branch, story, changedPaths, checkResult }) =>
  [
    checkResult !== 'passed' && 'ci did not pass',
    changedPaths.flat().some(isFactoryPath) && 'it changes the factory itself',
    changedPaths.length >= MAX_LISTED_FILES && 'it changes too many files to check',
    ...findStoryHolds(story, branch),
  ].filter(Boolean);
