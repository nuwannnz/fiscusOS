import type { ReactNode } from "react";

/** Empty cells in a total row join up, so the values stand out. */
export const hasLineAfter = (
  columnIds: readonly string[],
  total: Readonly<Record<string, ReactNode>>,
  index: number,
) => {
  const next = columnIds[index + 1];
  return next !== undefined && total[next] !== undefined;
};
