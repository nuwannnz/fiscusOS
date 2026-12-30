import { FieldError, Text } from "react-aria-components";
import { FIELD_ERROR, FIELD_HELP } from "../constants/field-classes.js";

export interface FieldMessageProps {
  readonly help?: string | undefined;
  /** Says what is wrong and how to fix it. Replaces the help text. */
  readonly error?: string | undefined;
}

export const FieldMessage = ({ help, error }: FieldMessageProps) => {
  if (error !== undefined) {
    return <FieldError className={FIELD_ERROR}>{error}</FieldError>;
  }
  return help === undefined ? null : (
    <Text slot="description" className={FIELD_HELP}>
      {help}
    </Text>
  );
};
