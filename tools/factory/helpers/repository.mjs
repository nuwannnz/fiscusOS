import { execFileSync } from 'node:child_process';
import { EPICS_FOLDER, MERGED_STORY_LINE, SPECS_FOLDER, STORY_ROW } from '../constants/readiness.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const captures = (text, pattern) => [...text.matchAll(pattern)].map(([, captured]) => captured);
const listFiles = (ref, folder) =>
  git('ls-tree', '--full-tree', '--name-only', ref, folder).split('\n').filter(Boolean);
const readFile = (ref, path) => git('show', `${ref}:${path}`).replaceAll('\r\n', '\n');

export const fetchDevelop = () => git('fetch', '--quiet', 'origin', 'develop');

export const readStories = (ref) =>
  listFiles(ref, EPICS_FOLDER).flatMap((path) => captures(readFile(ref, path), STORY_ROW));

export const readSpecs = (ref, stories) => {
  const files = new Set(listFiles(ref, SPECS_FOLDER));
  const withSpec = stories.filter((story) => files.has(`${SPECS_FOLDER}${story}.md`));
  return new Map(withSpec.map((story) => [story, readFile(ref, `${SPECS_FOLDER}${story}.md`)]));
};

export const readMergedStories = (ref) => new Set(captures(git('log', '--format=%B', ref), MERGED_STORY_LINE));
