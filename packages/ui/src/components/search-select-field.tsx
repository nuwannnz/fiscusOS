import { Button, ComboBox, Group, Input, Label } from "react-aria-components";
import {
  FIELD_CONTROL,
  FIELD_ICON_BUTTON,
  FIELD_LABEL,
  FIELD_WRAPPER,
} from "../constants/field-classes.js";
import { joinClasses } from "../helpers/join-classes.js";
import { FieldMessage, type FieldMessageProps } from "./field-message.js";
import { Icon } from "./icon.js";
import { OptionList, type Option } from "./option-list.js";

export interface SearchSelectFieldProps extends FieldMessageProps {
  readonly label: string;
  /** Put every word people may search for in the label, such as "6400 Insurance". */
  readonly options: readonly Option[];
  readonly value: string | null;
  /** Gives null when the person clears the field. */
  readonly onChange: (id: string | null) => void;
  readonly isDisabled?: boolean;
}

export const SearchSelectField = ({
  label,
  options,
  value,
  onChange,
  help,
  error,
  isDisabled = false,
}: SearchSelectFieldProps) => (
  <ComboBox
    className={FIELD_WRAPPER}
    defaultItems={options}
    value={value}
    onChange={(key) => onChange(key === null ? null : String(key))}
    allowsEmptyCollection
    isInvalid={error !== undefined}
    isDisabled={isDisabled}
    validationBehavior="aria"
  >
    <Label className={FIELD_LABEL}>{label}</Label>
    <Group
      className={joinClasses(
        FIELD_CONTROL,
        "flex items-center pr-1 data-focus-within:outline-2 data-focus-within:outline-offset-2 data-focus-within:outline-accent",
      )}
    >
      <Input className="min-w-0 flex-1 self-stretch bg-transparent pl-2.75 outline-none" />
      <Button className={FIELD_ICON_BUTTON}>
        <Icon name="open" size={14} />
      </Button>
    </Group>
    <FieldMessage help={help} error={error} />
    <OptionList />
  </ComboBox>
);
