import type { ReactNode } from "react";
import { Tooltip, TooltipTrigger } from "react-aria-components";

export interface WithTooltipProps {
  readonly text: string;
  readonly placement?: "top" | "bottom" | "right";
  readonly isDisabled?: boolean;
  readonly children: ReactNode;
}

export const WithTooltip = ({
  text,
  placement = "bottom",
  isDisabled = false,
  children,
}: WithTooltipProps) => (
  <TooltipTrigger delay={400} isDisabled={isDisabled}>
    {children}
    <Tooltip
      placement={placement}
      offset={6}
      className="rounded-option bg-tooltip px-2.5 py-1.25 text-label text-on-tooltip"
    >
      {text}
    </Tooltip>
  </TooltipTrigger>
);
