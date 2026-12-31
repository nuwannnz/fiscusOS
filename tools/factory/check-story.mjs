import { readFileSync } from 'node:fs';
import { countLines, readPlannedFiles } from './helpers/plan.mjs';
import { findApprovalBlockers, findTextProblems } from './helpers/spec.mjs';
import { normaliseText } from './helpers/text.mjs';

const [file] = process.argv.slice(2);
if (!file) {
  console.error('Give the file that holds the text of the story.');
  process.exit(1);
}

const text = normaliseText(readFileSync(file, 'utf8'));
const problems = findTextProblems(text);
if (problems.length > 0) {
  console.error(['This story cannot be published:', ...problems.map((problem) => `- ${problem}`)].join('\n'));
  process.exit(1);
}

const files = readPlannedFiles(text);
console.log(`The plan has ${countLines(files)} changed lines in ${files.length} files.`);
for (const blocker of findApprovalBlockers(text)) console.log(`Blocks approval: ${blocker}.`);
