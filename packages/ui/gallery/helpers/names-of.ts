/** The keys of a variant list, so that a new variant is shown without extra work. */
export const namesOf = <Name extends string>(variants: Record<Name, unknown>) =>
  Object.keys(variants) as Name[];
