type Defined<Props> = { [Key in keyof Props]?: Exclude<Props[Key], undefined> };

/** React Aria treats a missing prop and an undefined one differently, so leave undefined ones out. */
export const omitUndefined = <Props extends object>(props: Props) =>
  Object.fromEntries(
    Object.entries(props).filter(([, value]) => value !== undefined),
  ) as Defined<Props>;
