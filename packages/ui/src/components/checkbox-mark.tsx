import { Icon } from "./icon.js";

export interface CheckboxMarkProps {
  readonly isSelected: boolean;
  readonly isIndeterminate: boolean;
}

/** The box itself. It reads its state from the `group/check` around it. */
export const CheckboxMark = ({
  isSelected,
  isIndeterminate,
}: CheckboxMarkProps) => (
  <span className="grid size-4 flex-none place-items-center rounded-check border border-line-field bg-field text-on-primary group-data-disabled/check:bg-neutral-soft group-data-focus-visible/check:outline-2 group-data-focus-visible/check:outline-offset-2 group-data-focus-visible/check:outline-accent group-data-indeterminate/check:border-primary group-data-indeterminate/check:bg-primary group-data-selected/check:border-primary group-data-selected/check:bg-primary">
    {isIndeterminate && <Icon name="mixed" size={12} />}
    {isSelected && !isIndeterminate && <Icon name="check" size={12} />}
  </span>
);
