export const normaliseText = (body) => (body ?? '').replaceAll('\r\n', '\n').trim();

export const sectionBody = (text, title) => {
  const section = text.split(/^## /m).find((part) => part.startsWith(`${title}\n`));
  return section?.slice(title.length).trim() ?? '';
};

export const withoutSection = (text, title) =>
  text
    .split(/^(?=## )/m)
    .filter((part) => !part.startsWith(`## ${title}\n`))
    .join('');
