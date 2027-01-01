import { Button, type ButtonVariant, Dialog, TextField } from "@fiscus-os/ui";
import {
  useEffect,
  useId,
  useState,
  type ReactNode,
  type SubmitEvent,
} from "react";
import { useFetcher } from "react-router";
import type { ApiFailure } from "../../api/api-failure.js";
import { FailureNotice } from "../../shell/failure-notice.js";

export interface ConfirmPasswordDialogProps {
  readonly title: string;
  /** Says that the action failed. */
  readonly failureTitle?: string;
  /** What will happen. */
  readonly children: ReactNode;
  readonly confirmLabel: string;
  readonly variant: ButtonVariant;
  /** The address of an action that returns a failure, or leads to another page. */
  readonly action: string;
  /** Sent together with `currentPassword`. */
  readonly fields?: Readonly<Record<string, string>>;
  /** Called when `fields` are wrong, which only the page below can show. */
  readonly onInvalidFields?: (failure: ApiFailure) => void;
  readonly onClose: () => void;
}

/** Asks for the user's own password before a sensitive change. */
export const ConfirmPasswordDialog = ({
  title,
  failureTitle = "Nothing was changed",
  children,
  confirmLabel,
  variant,
  action,
  fields = {},
  onInvalidFields,
  onClose,
}: ConfirmPasswordDialogProps) => {
  const formId = useId();
  const { submit, state, data: failure } = useFetcher<ApiFailure>();
  const [currentPassword, setCurrentPassword] = useState("");
  const [isChecked, setChecked] = useState(false);
  const isPending = state !== "idle";

  useEffect(() => {
    if (!isPending && failure?.fields.length) onInvalidFields?.(failure);
  }, [isPending, failure, onInvalidFields]);

  const send = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setChecked(true);
    if (isPending || currentPassword === "") return;
    void submit({ ...fields, currentPassword }, { method: "post", action });
  };

  return (
    <Dialog
      title={title}
      isOpen
      // Closing would not stop a change that was already sent.
      onOpenChange={() => !isPending && onClose()}
      actions={(close) => (
        <>
          <Button isDisabled={isPending} onPress={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            variant={variant}
            isPending={isPending}
          >
            {confirmLabel}
          </Button>
        </>
      )}
    >
      <p>{children}</p>
      {failure && !isPending && (
        <FailureNotice title={failureTitle} failure={failure} />
      )}
      <form id={formId} method="post" noValidate onSubmit={send}>
        <TextField
          label="Your password"
          type="password"
          autoComplete="current-password"
          isRequired
          value={currentPassword}
          onChange={setCurrentPassword}
          {...(isChecked &&
            currentPassword === "" && { error: "Enter your password." })}
        />
      </form>
    </Dialog>
  );
};
