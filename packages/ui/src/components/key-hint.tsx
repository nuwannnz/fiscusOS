import type { ReactNode } from "react";
import { Keyboard } from "react-aria-components";

export interface KeyHintProps {
  readonly keys: readonly string[];
  readonly children: ReactNode;
}

export const KeyHint = ({ keys, children }: KeyHintProps) => (
  <span className="inline-flex items-center gap-1.5 text-label text-muted">
    {keys.map((key) => (
      <Keyboard
        key={key}
        className="rounded-check bg-neutral-soft px-1.5 py-0.5 font-sans text-[12px] font-medium text-ink"
      >
        {key}
      </Keyboard>
    ))}
    {children}
  </span>
);
