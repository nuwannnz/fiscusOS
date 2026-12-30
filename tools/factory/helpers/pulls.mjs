import { REQUIRED_CHECK, STORY_LINK } from '../constants/merge.mjs';
import { owner, read, readAll, repository } from './github.mjs';
import { isOwner, readStory } from './stories.mjs';

export const isCheckRequired = () =>
  read('branches/develop').protection.required_status_checks?.contexts.includes(REQUIRED_CHECK) ?? false;

export const findPull = (branch) =>
  readAll(`pulls?state=open&base=develop&head=${owner}:${branch}&per_page=100`).find(
    ({ draft, user, head }) => !draft && isOwner(user) && head.repo?.full_name === repository,
  );

export const readCheckResult = (sha) => {
  const { check_runs: runs } = read(`commits/${sha}/check-runs?check_name=${REQUIRED_CHECK}&per_page=100`);
  const results = runs.filter(({ app }) => app.slug === 'github-actions').map(({ conclusion }) => conclusion);
  if (results.length === 0 || results.includes(null)) return 'unfinished';
  return results.every((result) => result === 'success') ? 'passed' : 'failed';
};

export const readChangedPaths = (number) =>
  readAll(`pulls/${number}/files?per_page=100`).map((file) => [file.filename, file.previous_filename].filter(Boolean));

export const readLinkedStory = (body) => {
  const issue = body?.replaceAll('\r', '').match(STORY_LINK)?.[1];
  return issue && readStory(issue);
};
