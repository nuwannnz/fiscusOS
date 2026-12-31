import {
  Input,
  Label,
  TextField as AriaTextField,
} from "react-aria-components";
import {
  FIELD_CONTROL,
  FIELD_LABEL,
  FIELD_WRAPPER,
} from "../constants/field-classes.js";
import { joinClasses } from "../helpers/join-classes.js";
import { omitUndefined } from "../helpers/omit-undefined.js";
import { FieldMessage, type FieldMessageProps } from "./field-message.js";

export interface TextFieldProps extends FieldMessageProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly type?: "text" | "email" | "password";
  /** Sets digits in line and opens the number keypad on phones. */
  readonly isAmount?: boolean;
  readonly isRequired?: boolean;
  readonly isDisabled?: boolean;
  readonly isReadOnly?: boolean;
  /** Lets browsers and password managers fill the field, such as "email". */
  readonly autoComplete?: string;
}

export const TextField = ({
  label,
  value,
  onChange,
  help,
  error,
  type = "text",
  isAmount = false,
  isRequired = false,
  isDisabled = false,
  isReadOnly = false,
  autoComplete,
}: TextFieldProps) => (
  <AriaTextField
    className={FIELD_WRAPPER}
    type={type}
    value={value}
    onChange={onChange}
    isInvalid={error !== undefined}
    isRequired={isRequired}
    isDisabled={isDisabled}
    isReadOnly={isReadOnly}
    validationBehavior="aria"
    {...(isAmount && { inputMode: "decimal" })}
    {...omitUndefined({ autoComplete })}
  >
    <Label className={FIELD_LABEL}>{label}</Label>
    <Input
      className={joinClasses(
        FIELD_CONTROL,
        "px-2.75",
        isAmount && "tabular-nums",
      )}
    />
    <FieldMessage help={help} error={error} />
  </AriaTextField>
);
