export const TABLE =
  "w-full border-separate border-spacing-0 overflow-clip rounded-control border border-line-table bg-surface text-body tabular-nums";

/** Lines sit on the right and bottom of each cell, so they never double up. */
export const TABLE_CELL =
  "border-r border-b border-line-cell last:border-r-0 -outline-offset-2";

export const TABLE_HEAD_CELL =
  "border-b-line-table bg-surface-soft text-label font-medium text-muted";

export const TABLE_CELL_SPACE =
  "px-2.5 py-1 whitespace-nowrap max-md:px-1.25 max-md:whitespace-normal";

export const TABLE_TOTAL_CELL =
  "bg-surface-soft font-semibold group-first/row:border-t group-first/row:border-t-line-table group-last/row:border-b-0";

export const TABLE_DENSITIES = {
  compact: "h-row",
  comfortable: "h-row-comfortable",
} as const;

export const TABLE_ALIGNMENTS = {
  start: "text-left",
  end: "text-right max-md:whitespace-nowrap",
} as const;

/** Widths apply from tablets up. Phones share the space out by content. */
export const COLUMN_WIDTH = "md:w-(--column-width)";

export const NO_LINE_AFTER = "border-r-transparent";

export const WIDE_ONLY = "max-md:hidden";
