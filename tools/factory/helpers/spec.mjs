import { APPROVED, NO_QUESTIONS, PROPOSAL_MARKER, REQUIRED_SECTIONS } from '../constants/readiness.mjs';

const headerValue = (text, key) => {
  const header = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
  return header.match(new RegExp(`^${key}: *(.*?) *$`, 'm'))?.[1] ?? '';
};

const sectionBody = (text, title) => {
  const section = text.split(/^## /m).find((part) => part.startsWith(`${title}\n`));
  return section?.slice(title.length).trim() ?? '';
};

export const readDependencies = (text) => headerValue(text, 'depends_on').match(/[^\s,[\]]+/g) ?? [];

export const findSpecProblems = (story, text, knownStories) => {
  if (text === undefined) return ['no spec'];
  const status = headerValue(text, 'status');
  const namedStory = headerValue(text, 'story');
  const questions = sectionBody(text, 'Open questions');
  return [
    namedStory !== story && `header names story "${namedStory}"`,
    status !== APPROVED && `status is "${status}", not "${APPROVED}"`,
    ...REQUIRED_SECTIONS.map((title) => !sectionBody(text, title) && `"${title}" is missing or empty`),
    questions && questions !== NO_QUESTIONS && 'has open questions',
    text.includes(PROPOSAL_MARKER) && `has a ${PROPOSAL_MARKER} marker`,
    ...readDependencies(text).map(
      (dependency) => !knownStories.has(dependency) && `depends on unknown story ${dependency}`,
    ),
  ].filter(Boolean);
};
