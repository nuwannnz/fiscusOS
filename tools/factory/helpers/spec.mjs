import { NO_QUESTIONS, PROPOSAL_MARKER, REQUIRED_SECTIONS, STORY_TITLE } from '../constants/factory.mjs';

const sectionBody = (text, title) => {
  const section = text.split(/^## /m).find((part) => part.startsWith(`${title}\n`));
  return section?.slice(title.length).trim() ?? '';
};

export const normaliseText = (body) => (body ?? '').replaceAll('\r\n', '\n').trim();
export const storyId = (title) => title.match(STORY_TITLE)?.[1];
export const storyOrder = (title) => title.match(STORY_TITLE)?.slice(2).map(Number) ?? [];
export const branchName = (id) => `claude/story-${id.toLowerCase()}`;

export const findSpecProblems = ({ title, body, isApproved, isByOwner }) => {
  const text = normaliseText(body);
  const questions = sectionBody(text, 'Open questions');
  return [
    !storyId(title) && 'the title must start with a story ID, such as "E0-1. "',
    !isByOwner && 'not written by the repository owner',
    !isApproved && 'not approved by the repository owner',
    ...REQUIRED_SECTIONS.map((section) => !sectionBody(text, section) && `"${section}" is missing or empty`),
    questions && questions !== NO_QUESTIONS && 'has open questions',
    text.includes(PROPOSAL_MARKER) && `has a ${PROPOSAL_MARKER} marker`,
  ].filter(Boolean);
};
