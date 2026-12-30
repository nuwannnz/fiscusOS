import { ToggleButton, ToggleButtonGroup } from "react-aria-components";

export interface FilterOption {
  readonly id: string;
  readonly label: string;
  readonly count?: number;
}

export interface FilterBarProps {
  readonly label: string;
  readonly options: readonly FilterOption[];
  readonly value: string;
  readonly onChange: (id: string) => void;
}

export const FilterBar = ({
  label,
  options,
  value,
  onChange,
}: FilterBarProps) => (
  <ToggleButtonGroup
    aria-label={label}
    disallowEmptySelection
    selectedKeys={[value]}
    onSelectionChange={(keys) => {
      const [chosen] = keys;
      if (chosen !== undefined && chosen !== value) onChange(String(chosen));
    }}
    className="inline-flex flex-wrap gap-0.5 rounded-control bg-neutral-soft p-0.75"
  >
    {options.map((option) => (
      <ToggleButton
        key={option.id}
        id={option.id}
        className="min-h-7 cursor-pointer rounded-option px-2.75 font-medium text-ink-soft data-selected:bg-raised data-selected:text-accent-ink data-selected:shadow-raised max-md:min-h-touch"
      >
        {option.label}
        {option.count !== undefined && ` ${option.count}`}
      </ToggleButton>
    ))}
  </ToggleButtonGroup>
);
