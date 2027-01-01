import type {
  PlatformUser,
  PlatformUserStatus,
} from "../domain/platform-user.js";
import type { EmailAddress } from "../domain/value-objects/email-address.js";
import type { PasswordHash } from "../domain/value-objects/password-hash.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";

export interface PlatformCredentials {
  readonly userId: PlatformUserId;
  readonly status: PlatformUserStatus;
  readonly passwordHash: PasswordHash;
}

export interface PlatformUsers {
  /** Adds nothing and returns false if there is already a platform admin. */
  addFirstAdmin(
    admin: PlatformUser,
    passwordHash: PasswordHash,
  ): Promise<boolean>;
  /** Finds nothing for an invited user, who has no password yet. */
  findCredentials(
    email: EmailAddress,
  ): Promise<PlatformCredentials | undefined>;
}
