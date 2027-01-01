import { platformSignInRoute } from "@fiscus-os/contracts";
import { Button, Dialog } from "@fiscus-os/ui";
import { useId, useState } from "react";
import { ApiFailure } from "../../api/api-failure.js";
import { callApi } from "../../api/call-api.js";
import { FailureNotice } from "../../shell/failure-notice.js";
import { type Credentials, SignInForm } from "./sign-in-form.js";

export interface SignInAgainDialogProps {
  readonly onAnswer: (isSignedIn: boolean) => void;
}

/**
 * Signs in without a router action, after which the router would load the page
 * again and leave it if signing in had failed.
 */
export const SignInAgainDialog = ({ onAnswer }: SignInAgainDialogProps) => {
  const formId = useId();
  const [isPending, setPending] = useState(false);
  const [failure, setFailure] = useState<ApiFailure>();

  const signIn = async (credentials: Credentials) => {
    setPending(true);
    setFailure(undefined);
    try {
      await callApi(platformSignInRoute, { body: credentials });
      onAnswer(true);
    } catch (error) {
      if (!(error instanceof ApiFailure)) throw error;
      setFailure(error);
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog
      title="Sign in again"
      isOpen
      onOpenChange={() => onAnswer(false)}
      actions={(close) => (
        <>
          <Button onPress={close}>Cancel</Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            isPending={isPending}
          >
            Sign in
          </Button>
        </>
      )}
    >
      <p>
        Your session has ended. Sign in to continue, and your work will be sent.
        If someone else signs in, it is discarded.
      </p>
      {failure && (
        <FailureNotice title="You are not signed in" failure={failure} />
      )}
      <SignInForm
        id={formId}
        isPending={isPending}
        onSubmit={(credentials) => void signIn(credentials)}
      />
    </Dialog>
  );
};
