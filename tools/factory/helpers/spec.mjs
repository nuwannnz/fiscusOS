import { NO_QUESTIONS, PROPOSAL_MARKER, REQUIRED_SECTIONS, STORY_TITLE } from '../constants/factory.mjs';
import { findPlanProblems } from './plan.mjs';
import { normaliseText, sectionBody } from './text.mjs';

export const storyId = (title) => title.match(STORY_TITLE)?.[1];
export const storyOrder = (title) => title.match(STORY_TITLE)?.slice(2).map(Number) ?? [];
export const branchName = (id) => `claude/story-${id.toLowerCase()}`;

export const findTextProblems = (text) => [
  ...REQUIRED_SECTIONS.filter((section) => !sectionBody(text, section)).map(
    (section) => `"${section}" is missing or empty`,
  ),
  ...findPlanProblems(text),
];

export const findApprovalBlockers = (text) => {
  const questions = sectionBody(text, 'Open questions');
  return [
    questions && questions !== NO_QUESTIONS && 'has open questions',
    text.includes(PROPOSAL_MARKER) && `has a ${PROPOSAL_MARKER} marker`,
  ].filter(Boolean);
};

export const findSpecProblems = ({ title, body, isApproved, isByOwner }) => {
  const text = normaliseText(body);
  return [
    !storyId(title) && 'the title must start with a story ID, such as "E0-1. "',
    !isByOwner && 'not written by the repository owner',
    !isApproved && 'not approved by the repository owner',
    ...findTextProblems(text),
    ...findApprovalBlockers(text),
  ].filter(Boolean);
};
