import { DEFAULT_REF } from './constants/readiness.mjs';
import { findCircularStories, findNextStory } from './helpers/order.mjs';
import { fetchDevelop, readMergedStories, readSpecs, readStories } from './helpers/repository.mjs';
import { findSpecProblems, readDependencies } from './helpers/spec.mjs';

const refuse = (lines) => {
  console.error(['The factory cannot start:', ...lines.map((line) => `- ${line}`)].join('\n'));
  process.exit(1);
};

const run = ([epic, refOption, givenRef]) => {
  if (!/^\d+$/.test(epic ?? '')) refuse(['give an epic number, such as 0']);
  const ref = refOption === '--ref' && givenRef ? givenRef : DEFAULT_REF;
  if (ref === DEFAULT_REF) fetchDevelop();

  const knownStories = new Set(readStories(ref));
  const stories = [...knownStories].filter((story) => story.startsWith(`E${epic}-`));
  if (stories.length === 0) refuse([`epic ${epic} has no stories on ${ref}`]);

  const specs = readSpecs(ref, stories);
  const dependencies = new Map(stories.map((story) => [story, readDependencies(specs.get(story) ?? '')]));
  const circular = findCircularStories(dependencies);
  const problems = stories.flatMap((story) =>
    findSpecProblems(story, specs.get(story), knownStories).map((problem) => `${story}: ${problem}`),
  );
  if (circular.length > 0) problems.push(`circular dependency among or before ${circular.join(', ')}`);
  if (problems.length > 0) refuse(problems);

  const merged = readMergedStories(ref);
  if (stories.every((story) => merged.has(story))) return `Every story in epic ${epic} has merged.`;
  const nextStory = findNextStory(dependencies, merged);
  if (!nextStory) refuse([`every remaining story in epic ${epic} waits for another epic`]);
  return `Every spec in epic ${epic} is approved.\nNext story: ${nextStory}`;
};

try {
  console.log(run(process.argv.slice(2)));
} catch (error) {
  refuse([(error.stderr || error.message).trim()]);
}
