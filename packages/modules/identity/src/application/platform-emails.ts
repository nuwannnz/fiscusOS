import type { PlatformUser } from "../domain/platform-user.js";
import type { OneTimeSecret } from "../domain/value-objects/one-time-secret.js";

/** Each returns whether the mail server accepted the email, and never fails. */
export interface PlatformEmails {
  sendInvitation(
    to: Pick<PlatformUser, "name" | "email">,
    secret: OneTimeSecret,
  ): Promise<boolean>;
  sendPasswordReset(
    to: Pick<PlatformUser, "name" | "email">,
    secret: OneTimeSecret,
  ): Promise<boolean>;
}
