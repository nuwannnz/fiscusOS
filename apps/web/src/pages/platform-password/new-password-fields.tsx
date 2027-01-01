import { TextField } from "@fiscus-os/ui";

export interface ChosenPassword {
  readonly password: string;
  readonly repeated: string;
}

export interface NewPasswordFieldsProps {
  readonly label: string;
  readonly value: ChosenPassword;
  readonly onChange: (value: ChosenPassword) => void;
  /** Whether the person has tried to send the form. */
  readonly isChecked: boolean;
  /** Why the API refused the password. */
  readonly error?: string;
}

/** For choosing a password, which is typed twice. */
export const NewPasswordFields = ({
  label,
  value,
  onChange,
  isChecked,
  error,
}: NewPasswordFieldsProps) => (
  <>
    <TextField
      label={label}
      type="password"
      autoComplete="new-password"
      isRequired
      value={value.password}
      onChange={(password) => onChange({ ...value, password })}
      help="Use at least 15 characters, such as a few words."
      {...(error && { error })}
    />
    <TextField
      label="Repeat the password"
      type="password"
      autoComplete="new-password"
      isRequired
      value={value.repeated}
      onChange={(repeated) => onChange({ ...value, repeated })}
      {...(isChecked &&
        value.password !== value.repeated && {
          error: "The passwords are not the same.",
        })}
    />
  </>
);
