import { Button, Card, Notice, TextField, TextLink } from "@fiscus-os/ui";
import { useState, type SubmitEvent } from "react";
import { useFetcher } from "react-router";
import { ApiFailure } from "../../api/api-failure.js";
import { fieldError } from "../../api/helpers/field-error.js";
import { FailureNotice } from "../../shell/failure-notice.js";
import { Page } from "../../shell/page.js";
import { PLATFORM_SIGN_IN } from "../platform/constants/platform.js";
import type { requestPasswordReset } from "./request-password-reset.js";

export const ForgottenPasswordPage = () => {
  const { submit, state, data } = useFetcher<typeof requestPasswordReset>();
  const [email, setEmail] = useState("");
  const isPending = state !== "idle";
  const result = isPending ? undefined : data;
  const failure = result instanceof ApiFailure ? result : undefined;

  const send = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;
    void submit({ email }, { method: "post" });
  };

  return (
    <Page title="Forgotten password">
      <p>We email you a link to choose a new password.</p>
      {result === "requested" && (
        <Notice tone="positive" title="Check your email">
          If this address belongs to an active platform user, a link is on its
          way. It works once, for 1 hour. If nothing arrives, check the address
          and your spam folder, then ask again.
        </Notice>
      )}
      {failure && <FailureNotice title="No link was sent" failure={failure} />}
      <Card title="Your account">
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
            {...fieldError(failure, "email")}
          />
          <Button type="submit" variant="primary" isPending={isPending}>
            Send the link
          </Button>
        </form>
      </Card>
      <p>
        <TextLink href={PLATFORM_SIGN_IN}>Back to sign-in</TextLink>
      </p>
    </Page>
  );
};
