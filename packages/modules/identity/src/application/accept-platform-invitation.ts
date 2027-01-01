import {
  OneTimeSecret,
  OneTimeSecretHash,
} from "../domain/value-objects/one-time-secret.js";
import { NewPassword } from "../domain/value-objects/password.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { PasswordHasher } from "./password-hasher.js";
import type { PlatformInvitations } from "./platform-invitations.js";

export { NewPassword, OneTimeSecret };

export class AcceptPlatformInvitation {
  constructor(
    private readonly invitations: PlatformInvitations,
    private readonly hasher: PasswordHasher,
  ) {}

  /** Returns nothing, and changes nothing, if the link does not work. */
  async execute(
    secret: OneTimeSecret,
    password: NewPassword,
  ): Promise<PlatformUserId | undefined> {
    const secretHash = OneTimeSecretHash.of(secret);
    // Hashing a password is slow, so strangers cannot ask for it.
    if (!(await this.invitations.isOpen(secretHash))) return undefined;
    return this.invitations.accept(
      secretHash,
      await this.hasher.hash(password),
    );
  }
}
