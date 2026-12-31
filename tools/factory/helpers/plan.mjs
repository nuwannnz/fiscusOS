import { MAX_CHANGED_LINES } from '../../pr-checks/constants/pr-checks.mjs';
import { PLAN_COLUMNS } from '../constants/factory.mjs';
import { sectionBody } from './text.mjs';

const readCells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim());

const readRows = (text) => {
  const lines = sectionBody(text, 'Plan').split('\n');
  const header = lines.findIndex((line) => readCells(line).join() === PLAN_COLUMNS.join());
  if (header === -1) return [];
  const rows = lines.slice(header + 2);
  const end = rows.findIndex((line) => !line.trim().startsWith('|'));
  return (end === -1 ? rows : rows.slice(0, end)).map(readCells);
};

const isValidRow = (cells) =>
  cells.length === PLAN_COLUMNS.length && /^`[^`]+`$/.test(cells[0]) && cells.slice(2).every((cell) => /^\d+$/.test(cell));

const toFile = ([file, , added, deleted]) => ({
  file: file.replaceAll('`', ''),
  added: Number(added),
  deleted: Number(deleted),
});

export const readPlannedFiles = (text) => readRows(text).filter(isValidRow).map(toFile);
export const countLines = (files) => files.reduce((total, { added, deleted }) => total + added + deleted, 0);

export const findPlanProblems = (text) => {
  if (!sectionBody(text, 'Plan')) return [];
  const rows = readRows(text);
  if (rows.length === 0) return [`the plan has no table of changed files with the columns ${PLAN_COLUMNS.join(', ')}`];
  const files = readPlannedFiles(text);
  const names = files.map(({ file }) => file);
  const lines = countLines(files);
  return [
    ...rows
      .filter((cells) => !isValidRow(cells))
      .map(([name]) => `the plan's row "${name}" needs a file in backticks, a change, and whole numbers of lines`),
    ...names
      .filter((name, index) => names.indexOf(name) !== index)
      .map((name) => `"${name}" is listed twice in the plan`),
    lines > MAX_CHANGED_LINES && `the plan changes ${lines} lines, over the limit of ${MAX_CHANGED_LINES}`,
  ].filter(Boolean);
};
