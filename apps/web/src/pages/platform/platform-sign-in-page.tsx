import { Button, Card, TextField } from "@fiscus-os/ui";
import { useState, type SubmitEvent } from "react";
import { useFetcher } from "react-router";
import { FailureNotice } from "../../shell/failure-notice.js";
import { Page } from "../../shell/page.js";
import type { signIn } from "./platform-actions.js";

export const PlatformSignInPage = () => {
  const { submit, state, data: failure } = useFetcher<typeof signIn>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isChecked, setChecked] = useState(false);
  const isPending = state !== "idle";

  const send = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setChecked(true);
    if (isPending || email.trim() === "" || password === "") return;
    void submit({ email, password }, { method: "post" });
  };

  return (
    <Page title="Platform sign-in">
      <p>For the people who operate this fiscusOS deployment.</p>
      {/* Removed while trying again, so that the same failure is announced again. */}
      {failure && !isPending && (
        <FailureNotice title="You are not signed in" failure={failure} />
      )}
      <Card title="Sign in">
        {/* The fields show their own messages instead of the browser's. */}
        <form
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
            {...(isChecked &&
              password === "" && { error: "Enter your password." })}
          />
          <Button type="submit" variant="primary" isPending={isPending}>
            Sign in
          </Button>
        </form>
      </Card>
    </Page>
  );
};
