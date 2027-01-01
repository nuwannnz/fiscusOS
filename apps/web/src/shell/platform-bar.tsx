import { Button, Menu, TopBar } from "@fiscus-os/ui";
import { useFetcher, useRouteLoaderData } from "react-router";
import {
  PLATFORM_ACCOUNT,
  PLATFORM_ROUTE_ID,
  PLATFORM_SIGN_OUT,
  PLATFORM_USERS,
} from "../pages/platform/constants/platform.js";
import type { loadPlatformUser } from "../pages/platform/load-platform-user.js";
import type { signOut } from "../pages/platform/platform-actions.js";
import {
  PLATFORM_ADMIN_TABS,
  PLATFORM_NAME,
  PLATFORM_TABS,
} from "./constants/shell.js";
import { FailureNotice } from "./failure-notice.js";

export interface PlatformBarProps {
  readonly current: string;
}

/** The header of every page for a signed-in platform user. */
export const PlatformBar = ({ current }: PlatformBarProps) => {
  const { submit, state, data: failure } = useFetcher<typeof signOut>();
  const user = useRouteLoaderData<typeof loadPlatformUser>(PLATFORM_ROUTE_ID);
  const isAdmin = user?.role === "platform-admin";
  const isPending = state !== "idle";
  const leave = () =>
    void submit(null, { method: "post", action: PLATFORM_SIGN_OUT });
  return (
    <>
      <TopBar
        title={PLATFORM_NAME}
        tabs={isAdmin ? PLATFORM_ADMIN_TABS : PLATFORM_TABS}
        current={current.startsWith(PLATFORM_USERS) ? PLATFORM_USERS : current}
      >
        <Menu
          trigger={<Button isPending={isPending}>Account</Button>}
          items={[
            { id: "account", label: "Your account", href: PLATFORM_ACCOUNT },
            { id: "sign-out", label: "Sign out", onSelect: leave },
          ]}
        />
      </TopBar>
      {failure && !isPending && (
        <div className="mx-auto max-w-3xl px-5 pt-5 max-md:px-3 max-md:pt-3">
          <FailureNotice title="You are still signed in" failure={failure} />
        </div>
      )}
    </>
  );
};
