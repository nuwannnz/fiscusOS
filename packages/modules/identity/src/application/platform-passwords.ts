import type { PlatformUser } from "../domain/platform-user.js";
import type { EmailAddress } from "../domain/value-objects/email-address.js";
import type { OneTimeSecretHash } from "../domain/value-objects/one-time-secret.js";
import type { PasswordHash } from "../domain/value-objects/password-hash.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { SessionId } from "../domain/value-objects/session-id.js";

/** A password that its user has just proved to know. */
export interface CheckedPassword {
  readonly userId: PlatformUserId;
  readonly passwordHash: PasswordHash;
}

/**
 * Replaces the passwords of active users. Each replacement also ends the user's
 * sessions and cancels their reset link.
 */
export interface PlatformPasswords {
  /** Keeps one session. Changes nothing if the checked password is not current. */
  change(
    checked: CheckedPassword,
    passwordHash: PasswordHash,
    keptSession: SessionId,
  ): Promise<boolean>;
  /** Replaces the user's reset link. Finds only an active user. */
  addResetLink(
    email: EmailAddress,
    secretHash: OneTimeSecretHash,
  ): Promise<PlatformUser | undefined>;
  isResetOpen(secretHash: OneTimeSecretHash): Promise<boolean>;
  /** Uses up the link. Does nothing if it is not open. */
  reset(
    secretHash: OneTimeSecretHash,
    passwordHash: PasswordHash,
  ): Promise<PlatformUserId | undefined>;
  /** Changes nothing if this is not the address of an active platform admin. */
  resetAdmin(email: EmailAddress, passwordHash: PasswordHash): Promise<boolean>;
}
