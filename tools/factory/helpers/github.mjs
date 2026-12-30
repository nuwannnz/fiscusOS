import { execFileSync } from 'node:child_process';

const run = (command, args) => execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const readRemote = () =>
  run('git', ['remote', 'get-url', 'origin'])
    .trim()
    .replace(/\.git$/, '')
    .split(/[/:]/)
    .slice(-2)
    .join('/');

export const repository = process.env.GITHUB_REPOSITORY || readRemote();
export const owner = repository.split('/')[0];

const callApi = (path, ...options) => run('gh', ['api', ...options, `repos/${repository}/${path}`]);

export const read = (path) => JSON.parse(callApi(path));
export const readAll = (path) => JSON.parse(callApi(path, '--paginate', '--slurp')).flat();

const write = (method, path, ...fields) =>
  callApi(path, '--method', method, ...fields.flatMap((field) => ['--raw-field', field]));

export const addLabel = (number, label) => write('POST', `issues/${number}/labels`, `labels[]=${label}`);
export const removeLabel = (number, label) =>
  write('DELETE', `issues/${number}/labels/${encodeURIComponent(label)}`);
export const comment = (number, body) => write('POST', `issues/${number}/comments`, `body=${body}`);
export const closeIssue = (number) =>
  write('PATCH', `issues/${number}`, 'state=closed', 'state_reason=completed');
export const squashMerge = (number, sha) =>
  write('PUT', `pulls/${number}/merge`, 'merge_method=squash', `sha=${sha}`);
export const continueMilestone = (milestone) =>
  write('POST', 'actions/workflows/factory.yml/dispatches', 'ref=develop', `inputs[milestone]=${milestone}`);
export const setStatus = (number, status) => write('PATCH', `issues/${number}`, `status=${status}`);
