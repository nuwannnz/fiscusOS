import type { PlatformUser } from "../domain/platform-user.js";
import type { OneTimeSecretHash } from "../domain/value-objects/one-time-secret.js";
import type { PasswordHash } from "../domain/value-objects/password-hash.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";

export interface PlatformInvitations {
  /** Adds the user with their link. Returns false if the email address is in use. */
  add(user: PlatformUser, secretHash: OneTimeSecretHash): Promise<boolean>;
  /** Replaces the link of a user who has not accepted yet. */
  renew(
    id: PlatformUserId,
    secretHash: OneTimeSecretHash,
  ): Promise<PlatformUser | "unknown" | "changed">;
  isOpen(secretHash: OneTimeSecretHash): Promise<boolean>;
  /** Uses up the link, and makes its user active. Does nothing if it is not open. */
  accept(
    secretHash: OneTimeSecretHash,
    passwordHash: PasswordHash,
  ): Promise<PlatformUserId | undefined>;
}
