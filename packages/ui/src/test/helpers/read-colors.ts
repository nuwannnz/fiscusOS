export interface ColorToken {
  readonly light: string;
  readonly dark: string;
}

export const readColors = (css: string): ReadonlyMap<string, ColorToken> =>
  new Map(
    [
      ...css.matchAll(
        /--color-([\w-]+): light-dark\((#[\da-f]{6}), (#[\da-f]{6})\);/g,
      ),
    ].map(([, name = "", light = "", dark = ""]) => [name, { light, dark }]),
  );
