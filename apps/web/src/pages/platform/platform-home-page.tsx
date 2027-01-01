import { Card } from "@fiscus-os/ui";
import { useRouteLoaderData } from "react-router";
import { Page } from "../../shell/page.js";
import { PLATFORM_ROUTE_ID, ROLE_NAMES } from "./constants/platform.js";
import type { loadPlatformUser } from "./load-platform-user.js";

export const PlatformHomePage = () => {
  const user = useRouteLoaderData<typeof loadPlatformUser>(PLATFORM_ROUTE_ID);
  if (!user) return null;
  return (
    <Page title="Platform home">
      <Card title="Your account">
        <dl className="flex flex-col gap-2">
          <div>
            <dt className="text-muted">Name</dt>
            <dd className="font-medium wrap-anywhere">{user.name}</dd>
          </div>
          <div>
            <dt className="text-muted">Role</dt>
            <dd className="font-medium">{ROLE_NAMES[user.role]}</dd>
          </div>
        </dl>
      </Card>
    </Page>
  );
};
