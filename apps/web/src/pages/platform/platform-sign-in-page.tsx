import { Button, Card, Notice, TextLink } from "@fiscus-os/ui";
import { useFetcher, useSearchParams } from "react-router";
import { FailureNotice } from "../../shell/failure-notice.js";
import { Page } from "../../shell/page.js";
import { PLATFORM_FORGOTTEN_PASSWORD } from "./constants/platform.js";
import type { signIn } from "./platform-actions.js";
import { SignInForm } from "./sign-in-form.js";

export const PlatformSignInPage = () => {
  const { submit, state, data: failure } = useFetcher<typeof signIn>();
  const [search] = useSearchParams();
  const isPending = state !== "idle";

  return (
    <Page title="Platform sign-in">
      <p>For the people who operate this fiscusOS deployment.</p>
      {search.get("password") === "set" && !failure && (
        <Notice tone="positive" title="Your password is set">
          Sign in with your email address and the new password.
        </Notice>
      )}
      {/* Removed while trying again, so that the same failure is announced again. */}
      {failure && !isPending && (
        <FailureNotice title="You are not signed in" failure={failure} />
      )}
      <Card title="Sign in">
        <SignInForm
          isPending={isPending}
          onSubmit={(credentials) =>
            void submit({ ...credentials }, { method: "post" })
          }
        >
          <Button type="submit" variant="primary" isPending={isPending}>
            Sign in
          </Button>
        </SignInForm>
      </Card>
      <p>
        <TextLink href={PLATFORM_FORGOTTEN_PASSWORD}>
          Forgotten your password?
        </TextLink>
      </p>
    </Page>
  );
};
