import { Button, Card, Notice, TextField } from "@fiscus-os/ui";
import { useEffect, useState, type SubmitEvent } from "react";
import { useFetcher } from "react-router";
import { ApiFailure } from "../../api/api-failure.js";
import { fieldError } from "../../api/helpers/field-error.js";
import { FailureNotice } from "../../shell/failure-notice.js";
import { NO_PASSWORD } from "../platform-password/constants/no-password.js";
import { NewPasswordFields } from "../platform-password/new-password-fields.js";
import type { changePassword } from "./account-actions.js";

export const PasswordCard = () => {
  const { submit, state, data } = useFetcher<typeof changePassword>();
  const [currentPassword, setCurrentPassword] = useState("");
  const [chosen, setChosen] = useState(NO_PASSWORD);
  const [isChecked, setChecked] = useState(false);
  const isPending = state !== "idle";
  const result = isPending ? undefined : data;
  const failure = result instanceof ApiFailure ? result : undefined;
  const isChanged = result === "changed";

  useEffect(() => {
    if (!isChanged) return;
    setCurrentPassword("");
    setChosen(NO_PASSWORD);
    setChecked(false);
  }, [isChanged]);

  const send = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setChecked(true);
    const { password: newPassword, repeated } = chosen;
    if (isPending || currentPassword === "" || newPassword !== repeated) return;
    void submit({ currentPassword, newPassword }, { method: "post" });
  };

  return (
    <>
      {isChanged && (
        <Notice tone="positive" title="Your password was changed">
          You stay signed in here, and were signed out everywhere else.
        </Notice>
      )}
      {failure && (
        <FailureNotice
          title="Your password was not changed"
          failure={failure}
        />
      )}
      <Card title="Change your password">
        <p>This signs you out everywhere else.</p>
        <form
          method="post"
          noValidate
          onSubmit={send}
          className="flex flex-col items-start gap-3"
        >
          <TextField
            label="Current password"
            type="password"
            autoComplete="current-password"
            isRequired
            value={currentPassword}
            onChange={setCurrentPassword}
            {...(isChecked &&
              currentPassword === "" && {
                error: "Enter your current password.",
              })}
          />
          <NewPasswordFields
            label="New password"
            value={chosen}
            onChange={setChosen}
            isChecked={isChecked}
            {...fieldError(failure, "newPassword")}
          />
          <Button type="submit" variant="primary" isPending={isPending}>
            Change the password
          </Button>
        </form>
      </Card>
    </>
  );
};
