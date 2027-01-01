import { Button, Card, Notice } from "@fiscus-os/ui";
import { useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { ConfirmPasswordDialog } from "../platform/confirm-password-dialog.js";
import { PLATFORM_USERS } from "../platform/constants/platform.js";
import type { ManagedUser } from "./load-platform-users.js";

/** For a user who has not chosen a password yet. */
export const InvitationCard = ({
  user: { id, email },
}: {
  readonly user: ManagedUser;
}) => {
  const [search] = useSearchParams();
  const result = search.get("invitation");
  // Sending leads to a new visit of this page, which closes the dialog.
  const { key } = useLocation();
  const [askedAt, setAskedAt] = useState<string>();

  return (
    <>
      {result === "sent" && (
        <Notice tone="positive" title="The invitation was sent">
          The link in it works once, for 72 hours.
        </Notice>
      )}
      {result === "not-sent" && (
        <Notice tone="negative" isUrgent title="The email was not sent">
          The user was saved, but the mail server did not accept the invitation.
          Check the address, then send it again. If it keeps failing, check the
          deployment&rsquo;s mail settings.
        </Notice>
      )}
      <Card title="Invitation">
        <p className="wrap-anywhere">
          Waiting for {email} to choose a password. Sending a new invitation
          cancels the link in the one before.
        </p>
        <div>
          <Button onPress={() => setAskedAt(key)}>Send a new invitation</Button>
        </div>
        {askedAt === key && (
          <ConfirmPasswordDialog
            title="Send a new invitation"
            failureTitle="Nothing was sent"
            confirmLabel="Send"
            variant="primary"
            action={`${PLATFORM_USERS}/${id}/invitation`}
            onClose={() => setAskedAt(undefined)}
          >
            The link sent to {email} before will stop working.
          </ConfirmPasswordDialog>
        )}
      </Card>
    </>
  );
};
