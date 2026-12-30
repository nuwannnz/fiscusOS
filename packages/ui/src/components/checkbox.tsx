import type { ReactNode } from "react";
import { Checkbox as AriaCheckbox } from "react-aria-components";
import { CheckboxMark } from "./checkbox-mark.js";

export type CheckboxProps = {
  readonly isSelected: boolean;
  readonly onChange: (isSelected: boolean) => void;
  readonly isDisabled?: boolean;
} & (
  | { readonly children: ReactNode; readonly label?: never }
  | {
      readonly children?: never;
      /** Spoken name, for a box with no text beside it. */
      readonly label: string;
    }
);

export const Checkbox = ({
  isSelected,
  onChange,
  isDisabled = false,
  label,
  children,
}: CheckboxProps) => (
  <AriaCheckbox
    isSelected={isSelected}
    onChange={onChange}
    isDisabled={isDisabled}
    className="group/check inline-flex cursor-pointer items-center gap-2 data-disabled:cursor-default data-disabled:text-muted max-md:min-h-touch"
    {...(label !== undefined && { "aria-label": label })}
  >
    {(state) => (
      <>
        <CheckboxMark {...state} />
        {children}
      </>
    )}
  </AriaCheckbox>
);
