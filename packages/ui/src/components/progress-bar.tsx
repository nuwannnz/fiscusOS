import { Label, ProgressBar as AriaProgressBar } from "react-aria-components";
import { joinClasses } from "../helpers/join-classes.js";

export interface ProgressBarProps {
  readonly title: string;
  /** Progress in words, such as "5 of 11 matched". */
  readonly note: string;
  readonly value: number;
  readonly total: number;
}

export const ProgressBar = ({
  title,
  note,
  value,
  total,
}: ProgressBarProps) => (
  <AriaProgressBar value={value} maxValue={total} valueLabel={note}>
    {({ percentage = 0 }) => (
      <>
        <div className="mb-1.75 flex items-baseline justify-between gap-3">
          <Label className="font-semibold">{title}</Label>
          <span className="text-label text-muted">{note}</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-check bg-chart-rest">
          <div
            style={{ width: `${percentage}%` }}
            className={joinClasses(
              "h-full rounded-check",
              percentage < 100 ? "bg-chart-main" : "bg-chart-done",
            )}
          />
        </div>
      </>
    )}
  </AriaProgressBar>
);
