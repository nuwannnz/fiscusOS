export const CHIP_TONES = {
  neutral: "bg-neutral-soft text-ink-soft",
  positive: "bg-positive-soft text-positive",
  info: "bg-info-soft text-info",
  warning: "bg-warning-soft text-warning",
  negative: "bg-negative-soft text-negative",
} as const;

export const NOTICE_TONES = {
  neutral: { panel: "bg-neutral-soft", title: "text-ink" },
  positive: { panel: "bg-positive-soft", title: "text-positive" },
  warning: { panel: "bg-warning-soft", title: "text-warning" },
  negative: { panel: "bg-negative-soft", title: "text-negative" },
} as const;

export const TILE_COLORS = {
  coral: "bg-tile-coral text-tile-coral-ink",
  teal: "bg-tile-teal text-tile-teal-ink",
  amber: "bg-tile-amber text-tile-amber-ink",
  pink: "bg-tile-pink text-tile-pink-ink",
  blue: "bg-tile-blue text-tile-blue-ink",
} as const;

export const BAR_KINDS = {
  overdue: "bg-chart-overdue",
  main: "bg-chart-main",
  later: "bg-chart-later",
  rest: "bg-chart-rest",
} as const;
