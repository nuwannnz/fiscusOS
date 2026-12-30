import { LABELS } from '../constants/factory.mjs';
import { owner, read, readAll } from './github.mjs';

export const isOwner = (user) => user?.login.toLowerCase() === owner.toLowerCase();
const hasLabel = (issue, name) => issue.labels.some((label) => label.name === name);

const readOwnerLabels = (issue) => {
  const labelled = readAll(`issues/${issue.number}/events?per_page=100`).filter(({ event }) => event === 'labeled');
  return (name) =>
    hasLabel(issue, name) && isOwner(labelled.findLast(({ label }) => label.name === name)?.actor);
};

const toStory = (issue) => {
  const hasOwnerLabel = readOwnerLabels(issue);
  return {
    number: issue.number,
    title: issue.title,
    body: issue.body,
    milestone: issue.milestone?.number,
    isOpen: issue.state === 'open',
    isByOwner: isOwner(issue.user),
    isApproved: hasOwnerLabel(LABELS.approved),
    hasGo: hasOwnerLabel(LABELS.go),
    isBuilding: hasLabel(issue, LABELS.building),
    isStopped: hasLabel(issue, LABELS.stopped),
  };
};

const readOpenBlockers = (number) =>
  readAll(`issues/${number}/dependencies/blocked_by?per_page=100`)
    .filter(({ state }) => state === 'open')
    .map((blocker) => blocker.number);

export const readStory = (number) => toStory(read(`issues/${number}`));

export const readMilestone = (milestone) =>
  readAll(`issues?milestone=${milestone}&state=all&per_page=100`)
    .filter((issue) => !issue.pull_request)
    .map((issue) => ({ ...toStory(issue), openBlockers: readOpenBlockers(issue.number) }));
