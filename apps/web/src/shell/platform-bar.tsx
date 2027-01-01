import { Button, Menu, TopBar } from "@fiscus-os/ui";
import { useFetcher } from "react-router";
import { PLATFORM_SIGN_OUT } from "../pages/platform/constants/platform.js";
import type { signOut } from "../pages/platform/platform-actions.js";
import { PLATFORM_NAME, PLATFORM_TABS } from "./constants/shell.js";
import { FailureNotice } from "./failure-notice.js";

export interface PlatformBarProps {
  readonly current: string;
}

/** The header of every page for a signed-in platform user. */
export const PlatformBar = ({ current }: PlatformBarProps) => {
  const { submit, state, data: failure } = useFetcher<typeof signOut>();
  const isPending = state !== "idle";
  const leave = () =>
    void submit(null, { method: "post", action: PLATFORM_SIGN_OUT });
  return (
    <>
      <TopBar title={PLATFORM_NAME} tabs={PLATFORM_TABS} current={current}>
        <Menu
          trigger={<Button isPending={isPending}>Account</Button>}
          items={[{ id: "sign-out", label: "Sign out", onSelect: leave }]}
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
