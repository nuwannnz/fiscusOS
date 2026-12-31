import { ComboBox, Input } from "react-aria-components";
import { omitUndefined } from "../helpers/omit-undefined.js";
import { OptionList, type Option } from "./option-list.js";

export interface EntryChoiceProps {
  readonly name: string;
  readonly options: readonly Option[];
  readonly value: string;
  readonly onChange: (id: string) => void;
  readonly isReadOnly: boolean;
  readonly className: string;
  readonly errorId?: string | undefined;
}

/** A type-to-search cell. */
export const EntryChoice = ({
  name,
  options,
  value,
  onChange,
  isReadOnly,
  className,
  errorId,
}: EntryChoiceProps) => (
  <ComboBox
    aria-label={name}
    defaultItems={options}
    value={value || null}
    onChange={(key) => onChange(key === null ? "" : String(key))}
    allowsEmptyCollection
    isReadOnly={isReadOnly}
    isInvalid={errorId !== undefined}
    validationBehavior="aria"
    {...omitUndefined({ "aria-describedby": errorId })}
  >
    <Input className={className} aria-label={name} />
    <OptionList />
  </ComboBox>
);
