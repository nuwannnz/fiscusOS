import {
  Button,
  ButtonLink,
  Card,
  SelectField,
  TextField,
} from "@fiscus-os/ui";
import { useState, type SubmitEvent } from "react";
import { useFetcher } from "react-router";
import { fieldError } from "../../api/helpers/field-error.js";
import { FailureNotice } from "../../shell/failure-notice.js";
import { Page } from "../../shell/page.js";
import { PLATFORM_USERS } from "../platform/constants/platform.js";
import { ROLE_OPTIONS } from "./constants/platform-users.js";
import type { inviteUser } from "./platform-user-actions.js";

export const InviteUserPage = () => {
  const { submit, state, data } = useFetcher<typeof inviteUser>();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("platform-staff");
  const isPending = state !== "idle";
  const failure = isPending ? undefined : data;

  const send = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isPending) void submit({ name, email, role }, { method: "post" });
  };

  return (
    <Page title="Invite a user">
      <p>They get an email with a link to choose their password.</p>
      {failure && (
        <FailureNotice title="Nobody was invited" failure={failure} />
      )}
      <Card title="New platform user">
        <form
          method="post"
          noValidate
          onSubmit={send}
          className="flex flex-col items-start gap-3"
        >
          <TextField
            label="Name"
            autoComplete="off"
            isRequired
            value={name}
            onChange={setName}
            {...fieldError(failure, "name")}
          />
          <TextField
            label="Email address"
            type="email"
            autoComplete="off"
            isRequired
            value={email}
            onChange={setEmail}
            {...fieldError(failure, "email")}
          />
          <SelectField
            label="Role"
            options={ROLE_OPTIONS}
            value={role}
            onChange={setRole}
            help="Platform admins can also invite users and change their access."
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" isPending={isPending}>
              Send the invitation
            </Button>
            <ButtonLink href={PLATFORM_USERS}>Cancel</ButtonLink>
          </div>
        </form>
      </Card>
    </Page>
  );
};
