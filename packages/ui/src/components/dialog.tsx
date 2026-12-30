import type { ReactElement, ReactNode } from "react";
import {
  Dialog as AriaDialog,
  DialogTrigger,
  Heading,
  Modal,
  ModalOverlay,
} from "react-aria-components";
import { omitUndefined } from "../helpers/omit-undefined.js";

export interface DialogProps {
  readonly title: string;
  readonly children: ReactNode;
  /** The buttons. Put the main action last. */
  readonly actions: (close: () => void) => ReactNode;
  /** The button that opens the dialog. Leave out to control it with `isOpen`. */
  readonly trigger?: ReactElement;
  readonly isOpen?: boolean;
  readonly onOpenChange?: (isOpen: boolean) => void;
}

/** Escape closes it. A press outside does not, so typed work is not lost by accident. */
export const Dialog = ({
  title,
  children,
  actions,
  trigger,
  isOpen,
  onOpenChange,
}: DialogProps) => {
  const openState = omitUndefined({ isOpen, onOpenChange });
  const modal = (
    <ModalOverlay
      className="fixed inset-x-0 top-0 z-20 flex h-(--visual-viewport-height) items-center justify-center bg-backdrop p-4"
      {...(!trigger && openState)}
    >
      <Modal className="max-h-full w-full max-w-md overflow-auto rounded-card border border-line-card bg-surface text-body text-ink shadow-overlay">
        <AriaDialog className="flex flex-col gap-3 p-5 outline-none">
          {({ close }) => (
            <>
              <Heading slot="title" className="text-title font-semibold">
                {title}
              </Heading>
              <div className="flex flex-col gap-3">{children}</div>
              <div className="mt-1 flex flex-wrap justify-end gap-2">
                {actions(close)}
              </div>
            </>
          )}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
  return trigger ? (
    <DialogTrigger {...openState}>
      {trigger}
      {modal}
    </DialogTrigger>
  ) : (
    modal
  );
};
