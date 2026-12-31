/** For sample data only. Real amounts use `Money` from `core`. */
const toCents = (text: string) =>
  Math.round(Number(text.replaceAll(",", "")) * 100) || 0;

const format = (cents: number) =>
  (cents / 100).toLocaleString("en-GB", { minimumFractionDigits: 2 });

export const tidySample = (text: string) =>
  text === "" ? "" : format(toCents(text));

export const sumSamples = (texts: readonly string[]) => {
  const cents = texts.reduce((total, text) => total + toCents(text), 0);
  return { cents, text: format(cents) };
};
