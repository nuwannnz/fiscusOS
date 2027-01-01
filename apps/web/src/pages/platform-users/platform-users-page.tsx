import { ButtonLink, Card, DataTable, TextLink } from "@fiscus-os/ui";
import { useLoaderData } from "react-router";
import { Page } from "../../shell/page.js";
import { PLATFORM_USERS, ROLE_NAMES } from "../platform/constants/platform.js";
import type { loadPlatformUsers } from "./load-platform-users.js";
import { UserStatus } from "./user-status.js";

export const PlatformUsersPage = () => {
  const users = useLoaderData<typeof loadPlatformUsers>();
  return (
    <Page title="Platform users">
      <Card
        title="Everyone"
        action={
          <ButtonLink variant="primary" href={`${PLATFORM_USERS}/invite`}>
            Invite a user
          </ButtonLink>
        }
      >
        <DataTable
          label="Platform users"
          rows={users}
          rowName={({ name }) => name}
          emptyMessage="There are no platform users."
          columns={[
            {
              id: "name",
              title: "Name",
              render: ({ id, name }) => (
                <TextLink href={`${PLATFORM_USERS}/${id}`}>{name}</TextLink>
              ),
            },
            {
              id: "email",
              title: "Email address",
              isWideOnly: true,
              render: ({ email }) => (
                <span className="whitespace-normal wrap-anywhere">{email}</span>
              ),
            },
            {
              id: "role",
              title: "Role",
              render: ({ role }) => ROLE_NAMES[role],
            },
            {
              id: "status",
              title: "Status",
              render: ({ status }) => <UserStatus status={status} />,
            },
          ]}
        />
      </Card>
    </Page>
  );
};
