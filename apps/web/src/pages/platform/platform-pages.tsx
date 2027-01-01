import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useSyncExternalStore,
} from "react";
import { Outlet, useLoaderData, useLocation } from "react-router";
import type { loadPlatformUser } from "./load-platform-user.js";
import { SignInAgainDialog } from "./sign-in-again-dialog.js";
import { signInPrompt } from "./sign-in-prompt.js";

/** Around every page for a signed-in platform user. */
export const PlatformPages = () => {
  const { id } = useLoaderData<typeof loadPlatformUser>();
  const { pathname } = useLocation();
  const isAsking = useSyncExternalStore(
    signInPrompt.subscribe,
    signInPrompt.isOpen,
  );

  useLayoutEffect(() => {
    signInPrompt.userId = id;
    return () => {
      signInPrompt.userId = undefined;
    };
  }, [id]);

  // A form that the person has left is not sent.
  useEffect(() => () => signInPrompt.answer(false), [pathname]);

  return (
    <>
      {/* Starts every page again for another user, so that no form stays. */}
      <Fragment key={id}>
        <Outlet />
      </Fragment>
      {isAsking && <SignInAgainDialog onAnswer={signInPrompt.answer} />}
    </>
  );
};
