import { TextField } from "@fiscus-os/ui";
import { useState, type ReactNode, type SubmitEvent } from "react";

export interface Credentials {
  readonly email: string;
  readonly password: string;
}

export interface SignInFormProps {
  readonly id?: string;
  readonly isPending: boolean;
  readonly onSubmit: (credentials: Credentials) => void;
  /** The button, unless it is outside the form. */
  readonly children?: ReactNode;
}

export const SignInForm = ({
  id,
  isPending,
  onSubmit,
  children,
}: SignInFormProps) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isChecked, setChecked] = useState(false);

  const send = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setChecked(true);
    if (isPending || email.trim() === "" || password === "") return;
    onSubmit({ email, password });
  };

  return (
    // The fields show their own messages instead of the browser's.
    <form
      id={id}
      method="post"
      noValidate
      onSubmit={send}
      className="flex flex-col items-start gap-3"
    >
      <TextField
        label="Email address"
        type="email"
        autoComplete="username"
        isRequired
        value={email}
        onChange={setEmail}
        {...(isChecked &&
          email.trim() === "" && { error: "Enter your email address." })}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        isRequired
        value={password}
        onChange={setPassword}
        {...(isChecked && password === "" && { error: "Enter your password." })}
      />
      {children}
    </form>
  );
};
