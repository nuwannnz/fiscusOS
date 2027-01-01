import {
  Button,
  ButtonLink,
  Card,
  SelectField,
  TextField,
} from "@fiscus-os/ui";
import { useCallback, useState, type SubmitEvent } from "react";
import type { ApiFailure } from "../../api/api-failure.js";
import { fieldError } from "../../api/helpers/field-error.js";
import { FailureNotice } from "../../shell/failure-notice.js";
import { Page } from "../../shell/page.js";
import { ConfirmPasswordDialog } from "../platform/confirm-password-dialog.js";
import { PLATFORM_USERS, ROLE_NAMES } from "../platform/constants/platform.js";
import { ROLE_OPTIONS } from "./constants/platform-users.js";
import type { ManagedUser } from "./load-platform-users.js";

export const InviteUserPage = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("platform-staff");
  const [failure, setFailure] = useState<ApiFailure>();
  const [isAsking, setAsking] = useState(false);

  const ask = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFailure(undefined);
    setAsking(true);
  };

  const showInvalidFields = useCallback((invalid: ApiFailure) => {
    setFailure(invalid);
    setAsking(false);
  }, []);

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
          onSubmit={ask}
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
            <Button type="submit" variant="primary">
              Send the invitation
            </Button>
            <ButtonLink href={PLATFORM_USERS}>Cancel</ButtonLink>
          </div>
        </form>
      </Card>
      {isAsking && (
        <ConfirmPasswordDialog
          title="Send the invitation"
          failureTitle="Nobody was invited"
          confirmLabel="Send"
          variant="primary"
          action={`${PLATFORM_USERS}/invite`}
          fields={{ name, email, role }}
          onInvalidFields={showInvalidFields}
          onClose={() => setAsking(false)}
        >
          {email || "The new user"} will be:{" "}
          {ROLE_NAMES[role as ManagedUser["role"]]}.
        </ConfirmPasswordDialog>
      )}
    </Page>
  );
};
