import { Button, Label, Select, SelectValue } from "react-aria-components";
import {
  FIELD_CONTROL,
  FIELD_LABEL,
  FIELD_WRAPPER,
} from "../constants/field-classes.js";
import { LABELS } from "../constants/labels.js";
import { joinClasses } from "../helpers/join-classes.js";
import { FieldMessage, type FieldMessageProps } from "./field-message.js";
import { Icon } from "./icon.js";
import { OptionList, type Option } from "./option-list.js";

export interface SelectFieldProps extends FieldMessageProps {
  readonly label: string;
  /** For long lists, such as accounts, use `SearchSelectField`. */
  readonly options: readonly Option[];
  readonly value: string | null;
  readonly onChange: (id: string) => void;
  readonly placeholder?: string;
  readonly isDisabled?: boolean;
}

export const SelectField = ({
  label,
  options,
  value,
  onChange,
  help,
  error,
  placeholder = LABELS.selectPlaceholder,
  isDisabled = false,
}: SelectFieldProps) => (
  <Select
    className={FIELD_WRAPPER}
    value={value}
    onChange={(key) => {
      if (key !== null) onChange(String(key));
    }}
    placeholder={placeholder}
    isInvalid={error !== undefined}
    isDisabled={isDisabled}
    validationBehavior="aria"
  >
    <Label className={FIELD_LABEL}>{label}</Label>
    <Button
      className={joinClasses(
        FIELD_CONTROL,
        "flex cursor-pointer items-center justify-between gap-2 px-2.75 text-left",
      )}
    >
      <SelectValue className="truncate data-placeholder:text-muted" />
      <span className="text-muted">
        <Icon name="open" size={14} />
      </span>
    </Button>
    <FieldMessage help={help} error={error} />
    <OptionList options={options} />
  </Select>
);
