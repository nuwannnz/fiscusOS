export const BUTTON_BASE =
  "inline-flex min-h-control cursor-pointer items-center justify-center gap-1.75 rounded-control border text-body font-medium whitespace-nowrap no-underline shadow-control data-disabled:cursor-default data-disabled:border-neutral-soft data-disabled:bg-neutral-soft data-disabled:text-muted data-disabled:shadow-none data-pending:cursor-progress max-md:min-h-touch";

export const BUTTON_VARIANTS = {
  secondary:
    "border-line-control bg-surface text-ink data-hovered:bg-surface-soft",
  primary:
    "border-primary bg-primary text-on-primary data-hovered:bg-primary-hover data-pending:bg-primary-hover",
  danger:
    "border-line-control bg-surface text-negative data-hovered:bg-surface-soft",
} as const;
