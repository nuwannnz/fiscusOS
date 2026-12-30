import { IN_PROGRESS, LABELS } from './constants/factory.mjs';
import { decide } from './helpers/decide.mjs';
import { addLabel, comment, removeLabel, setStatus } from './helpers/github.mjs';
import { startSession } from './helpers/routine.mjs';
import { readMilestone } from './helpers/stories.mjs';

const [milestone, option] = process.argv.slice(2);
const isCheck = option === '--check';

const fail = (message) => {
  console.error(message);
  process.exitCode = 1;
};

const showOnBoard = (number) => {
  try {
    setStatus(number, IN_PROGRESS);
  } catch {
    console.warn(`Could not set the status of #${number}. The build is not affected.`);
  }
};

const start = async ({ number }) => {
  addLabel(number, LABELS.building);
  try {
    const session = await startSession(number);
    comment(number, `The factory is building this story: ${session}`);
    showOnBoard(number);
    console.log(`Started issue ${number}`);
  } catch (error) {
    addLabel(number, LABELS.stopped);
    removeLabel(number, LABELS.building);
    comment(number, `The factory could not start this story: ${error.message}. To retry, remove \`${LABELS.stopped}\`.`);
    fail(`Could not start issue ${number}: ${error.message}`);
  }
};

const refuse = (problems, stories) => {
  const message = ['The factory cannot start:', ...problems.map((problem) => `- ${problem}`)].join('\n');
  fail(message);
  if (isCheck) return;
  for (const { number } of stories.filter(({ hasGo }) => hasGo)) {
    comment(number, `${message}\n\nFix these, then add \`${LABELS.go}\` again.`);
    removeLabel(number, LABELS.go);
  }
};

const run = async () => {
  if (!/^\d+$/.test(milestone ?? '')) return fail('Give a milestone number, such as 1.');
  const stories = readMilestone(milestone);
  const { action, story, problems } = decide(stories, { needsGo: !isCheck });
  const actions = {
    ignore: () => console.log(`Nothing to do: no story has ${LABELS.go}.`),
    complete: () => console.log('Every story in this milestone is closed.'),
    wait: () => console.log(`Waiting: issue ${story.number} is building or stopped.`),
    refuse: () => refuse(problems, stories),
    start: () => (isCheck ? console.log(`Next issue: ${story.number}`) : start(story)),
  };
  return actions[action]();
};

await run();
