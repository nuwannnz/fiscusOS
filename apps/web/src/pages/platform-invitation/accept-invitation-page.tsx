import { Button, Card, Notice, TextField } from "@fiscus-os/ui";
import { useState, type SubmitEvent } from "react";
import { useFetcher, useLocation } from "react-router";
import { fieldError } from "../../api/helpers/field-error.js";
import { FailureNotice } from "../../shell/failure-notice.js";
import { Page } from "../../shell/page.js";
import type { acceptInvitation } from "./accept-invitation.js";

/** Opened from an invitation email. The secret is after the # of the address. */
export const AcceptInvitationPage = () => {
  const secret = useLocation().hash.slice(1);
  const { submit, state, data } = useFetcher<typeof acceptInvitation>();
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [isChecked, setChecked] = useState(false);
  const isPending = state !== "idle";
  const failure = isPending ? undefined : data;

  const send = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setChecked(true);
    if (isPending || password !== repeated) return;
    void submit({ secret, password }, { method: "post" });
  };

  return (
    <Page title="Choose your password">
      {secret === "" ? (
        <Notice tone="negative" title="This link is not complete">
          Open the link in your invitation email again, or copy all of it.
        </Notice>
      ) : (
        <>
          <p>You are invited to help operate this fiscusOS deployment.</p>
          {failure && (
            <FailureNotice title="No password was set" failure={failure} />
          )}
          <Card title="New password">
            <form
              method="post"
              noValidate
              onSubmit={send}
              className="flex flex-col items-start gap-3"
            >
              <TextField
                label="Password"
                type="password"
                autoComplete="new-password"
                isRequired
                value={password}
                onChange={setPassword}
                help="Use at least 15 characters, such as a few words."
                {...fieldError(failure, "password")}
              />
              <TextField
                label="Repeat the password"
                type="password"
                autoComplete="new-password"
                isRequired
                value={repeated}
                onChange={setRepeated}
                {...(isChecked &&
                  password !== repeated && {
                    error: "The passwords are not the same.",
                  })}
              />
              <Button type="submit" variant="primary" isPending={isPending}>
                Set the password
              </Button>
            </form>
          </Card>
        </>
      )}
    </Page>
  );
};
