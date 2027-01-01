import { Button, Card, Notice } from "@fiscus-os/ui";
import { useFetcher, useSearchParams } from "react-router";
import { FailureNotice } from "../../shell/failure-notice.js";
import { PLATFORM_USERS } from "../platform/constants/platform.js";
import type { ManagedUser } from "./load-platform-users.js";
import type { resendInvitation } from "./platform-user-actions.js";

/** For a user who has not chosen a password yet. */
export const InvitationCard = ({
  user: { id, email },
}: {
  readonly user: ManagedUser;
}) => {
  const {
    submit,
    state,
    data: failure,
  } = useFetcher<typeof resendInvitation>();
  const [search] = useSearchParams();
  const isPending = state !== "idle";
  const result = isPending || failure ? undefined : search.get("invitation");

  return (
    <>
      {failure && !isPending && (
        <FailureNotice title="Nothing was sent" failure={failure} />
      )}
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
          <Button
            isPending={isPending}
            onPress={() =>
              void submit(null, {
                method: "post",
                action: `${PLATFORM_USERS}/${id}/invitation`,
              })
            }
          >
            Send a new invitation
          </Button>
        </div>
      </Card>
    </>
  );
};
