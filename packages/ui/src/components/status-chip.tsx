import type { ReactNode } from "react";
import { CHIP_TONES } from "../constants/tones.js";
import { joinClasses } from "../helpers/join-classes.js";

export interface StatusChipProps {
  readonly tone?: keyof typeof CHIP_TONES;
  /** Always a word, so colour is never the only signal. */
  readonly children: ReactNode;
}

export const StatusChip = ({ tone = "neutral", children }: StatusChipProps) => (
  <span
    className={joinClasses(
      "inline-block rounded-chip px-2.25 py-0.5 text-label font-medium",
      CHIP_TONES[tone],
    )}
  >
    {children}
  </span>
);
