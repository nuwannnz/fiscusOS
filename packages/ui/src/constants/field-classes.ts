export const FIELD_WRAPPER = "group/field flex min-w-0 flex-col gap-1.25";

export const FIELD_LABEL = "text-body font-medium text-ink";

export const FIELD_HELP = "text-label text-muted";

export const FIELD_ERROR = "text-label text-negative";

/** The error edge is 2px but drawn inside, so the text does not move. */
export const FIELD_CONTROL =
  "min-h-control w-full min-w-0 rounded-control border border-line-field bg-field text-body text-ink group-data-invalid/field:border-negative group-data-invalid/field:inset-ring group-data-invalid/field:inset-ring-negative data-disabled:bg-neutral-soft data-disabled:text-muted max-md:min-h-touch";

export const FIELD_ICON_BUTTON =
  "grid size-6.5 flex-none max-md:size-10 cursor-pointer place-items-center rounded-chip text-muted data-hovered:bg-surface-soft data-hovered:text-ink data-disabled:cursor-default";

export const POPOVER =
  "rounded-menu border border-line-table bg-surface text-body text-ink shadow-overlay";

/** An option or action in a popover. */
export const LIST_ITEM =
  "flex min-h-row cursor-pointer items-center gap-3 rounded-option px-2.5 no-underline -outline-offset-2 max-md:min-h-touch";
