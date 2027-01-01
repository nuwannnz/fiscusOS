import { Button, Card, Notice } from "@fiscus-os/ui";
import { useState, type ReactNode, type SubmitEvent } from "react";
import { useFetcher, useLocation } from "react-router";
import type { ApiFailure } from "../../api/api-failure.js";
import { fieldError } from "../../api/helpers/field-error.js";
import { FailureNotice } from "../../shell/failure-notice.js";
import { Page } from "../../shell/page.js";
import { NO_PASSWORD } from "./constants/no-password.js";
import { NewPasswordFields } from "./new-password-fields.js";

export interface ChoosePasswordPageProps {
  readonly title: string;
  readonly introduction: string;
  /** What to do when part of the link is missing. */
  readonly incompleteLinkHelp: string;
  /** Shown with a failure, such as a link that no longer works. */
  readonly children?: ReactNode;
}

/** Opened from an email. The secret is after the # of the address. */
export const ChoosePasswordPage = ({
  title,
  introduction,
  incompleteLinkHelp,
  children,
}: ChoosePasswordPageProps) => {
  const secret = useLocation().hash.slice(1);
  const { submit, state, data } = useFetcher<ApiFailure>();
  const [chosen, setChosen] = useState(NO_PASSWORD);
  const [isChecked, setChecked] = useState(false);
  const isPending = state !== "idle";
  const failure = isPending ? undefined : data;

  const send = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setChecked(true);
    const { password, repeated } = chosen;
    if (isPending || password !== repeated) return;
    void submit({ secret, password }, { method: "post" });
  };

  return (
    <Page title={title}>
      {secret === "" ? (
        <Notice tone="negative" title="This link is not complete">
          {incompleteLinkHelp}
        </Notice>
      ) : (
        <>
          <p>{introduction}</p>
          {failure && (
            <>
              <FailureNotice title="No password was set" failure={failure} />
              {children}
            </>
          )}
          <Card title="New password">
            <form
              method="post"
              noValidate
              onSubmit={send}
              className="flex flex-col items-start gap-3"
            >
              <NewPasswordFields
                label="Password"
                value={chosen}
                onChange={setChosen}
                isChecked={isChecked}
                {...fieldError(failure, "password")}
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
