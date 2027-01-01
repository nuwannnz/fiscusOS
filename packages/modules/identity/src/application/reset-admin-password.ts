import { EmailAddress } from "../domain/value-objects/email-address.js";
import { NewPassword } from "../domain/value-objects/password.js";
import type { PasswordHasher } from "./password-hasher.js";
import type { PlatformPasswords } from "./platform-passwords.js";

export { EmailAddress, NewPassword };

/** For whoever runs the deployment, when no email can be sent. */
export class ResetAdminPassword {
  constructor(
    private readonly passwords: Pick<PlatformPasswords, "resetAdmin">,
    private readonly hasher: PasswordHasher,
  ) {}

  /** Returns false, and changes nothing, if no active platform admin has the address. */
  async execute(email: EmailAddress, password: NewPassword): Promise<boolean> {
    return this.passwords.resetAdmin(email, await this.hasher.hash(password));
  }
}
