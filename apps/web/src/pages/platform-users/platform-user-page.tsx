import { Card, TextLink } from "@fiscus-os/ui";
import { useLoaderData } from "react-router";
import { Page } from "../../shell/page.js";
import { PLATFORM_USERS, ROLE_NAMES } from "../platform/constants/platform.js";
import { AccessCard } from "./access-card.js";
import { InvitationCard } from "./invitation-card.js";
import type { loadManagedUser } from "./load-platform-users.js";
import { UserStatus } from "./user-status.js";

export const PlatformUserPage = () => {
  const user = useLoaderData<typeof loadManagedUser>();
  return (
    <Page title={user.name}>
      <p>
        <TextLink href={PLATFORM_USERS}>All platform users</TextLink>
      </p>
      {user.status === "invited" && <InvitationCard user={user} />}
      <Card title="Details">
        <dl className="flex flex-col gap-2">
          <div>
            <dt className="text-muted">Email address</dt>
            <dd className="font-medium wrap-anywhere">{user.email}</dd>
          </div>
          <div>
            <dt className="text-muted">Role</dt>
            <dd className="font-medium">{ROLE_NAMES[user.role]}</dd>
          </div>
          <div>
            <dt className="text-muted">Status</dt>
            <dd>
              <UserStatus status={user.status} />
            </dd>
          </div>
        </dl>
      </Card>
      {user.status !== "deactivated" && (
        <AccessCard key={user.id} user={user} />
      )}
    </Page>
  );
};
