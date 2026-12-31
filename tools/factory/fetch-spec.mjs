import { mkdirSync, writeFileSync } from 'node:fs';
import { SPEC_FOLDER } from './constants/factory.mjs';
import { readPlannedFiles } from './helpers/plan.mjs';
import { branchName, findSpecProblems, storyId } from './helpers/spec.mjs';
import { readStory } from './helpers/stories.mjs';
import { normaliseText, sectionBody, withoutSection } from './helpers/text.mjs';

const refuse = (problems) => {
  console.error(['This story cannot be built:', ...problems.map((problem) => `- ${problem}`)].join('\n'));
  process.exit(1);
};

const [issue] = process.argv.slice(2);
if (!/^\d+$/.test(issue ?? '')) refuse(['give an issue number, such as 12']);

const story = readStory(issue);
const problems = [...(story.isOpen ? [] : ['the issue is closed']), ...findSpecProblems(story)];
if (problems.length > 0) refuse(problems);

mkdirSync(SPEC_FOLDER, { recursive: true });
writeFileSync(`${SPEC_FOLDER}/.gitignore`, '*\n');
const text = normaliseText(story.body);
writeFileSync(`${SPEC_FOLDER}/spec.md`, `# ${story.title}\n\n${withoutSection(text, 'Plan')}\n`);
writeFileSync(`${SPEC_FOLDER}/plan.md`, `# Plan for ${story.title}\n\n${sectionBody(text, 'Plan')}\n`);
const id = storyId(story.title);
console.log(JSON.stringify({ issue: story.number, story: id, branch: branchName(id), files: readPlannedFiles(text) }));
