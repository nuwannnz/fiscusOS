import {
  OneTimeSecret,
  OneTimeSecretHash,
} from "../domain/value-objects/one-time-secret.js";
import { NewPassword } from "../domain/value-objects/password.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { PasswordHasher } from "./password-hasher.js";
import type { PlatformPasswords } from "./platform-passwords.js";

export { NewPassword, OneTimeSecret };

/** With the link from an email, for a user who forgot their password. */
export class ResetPlatformPassword {
  constructor(
    private readonly passwords: Pick<
      PlatformPasswords,
      "isResetOpen" | "reset"
    >,
    private readonly hasher: PasswordHasher,
  ) {}

  /** Returns nothing, and changes nothing, if the link does not work. */
  async execute(
    secret: OneTimeSecret,
    password: NewPassword,
  ): Promise<PlatformUserId | undefined> {
    const secretHash = OneTimeSecretHash.of(secret);
    // Hashing a password is slow, so strangers cannot ask for it.
    if (!(await this.passwords.isResetOpen(secretHash))) return undefined;
    return this.passwords.reset(secretHash, await this.hasher.hash(password));
  }
}
