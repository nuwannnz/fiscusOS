import { findSpecProblems, storyOrder } from './spec.mjs';

const byStoryOrder = (first, second) => {
  const [firstEpic, firstStory] = storyOrder(first.title);
  const [secondEpic, secondStory] = storyOrder(second.title);
  return firstEpic - secondEpic || firstStory - secondStory;
};

export const decide = (stories, { needsGo = true } = {}) => {
  if (needsGo && !stories.some(({ hasGo }) => hasGo)) return { action: 'ignore' };

  if (stories.length === 0) return { action: 'refuse', problems: ['the milestone has no stories'] };
  const remaining = stories.filter(({ isOpen }) => isOpen);
  if (remaining.length === 0) return { action: 'complete' };

  const active = remaining.find(({ isBuilding, isStopped }) => isBuilding || isStopped);
  if (active) return { action: 'wait', story: active };

  const problems = remaining.flatMap((story) =>
    findSpecProblems(story).map((problem) => `#${story.number}: ${problem}`),
  );
  if (problems.length > 0) return { action: 'refuse', problems };

  const story = remaining.toSorted(byStoryOrder).find(({ openBlockers }) => openBlockers.length === 0);
  if (story) return { action: 'start', story };
  const waiting = remaining.map(
    ({ number, openBlockers }) => `#${number} waits for ${openBlockers.map((blocker) => `#${blocker}`).join(', ')}`,
  );
  return { action: 'refuse', problems: waiting };
};
