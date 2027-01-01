import { EmailAddress } from "../domain/value-objects/email-address.js";
import { NewPassword } from "../domain/value-objects/password.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { PlatformUserName } from "../domain/value-objects/platform-user-name.js";
import type { PasswordHasher } from "./password-hasher.js";
import type { PlatformUsers } from "./platform-users.js";

export { EmailAddress, NewPassword, PlatformUserName };

export interface FirstAdmin {
  readonly name: PlatformUserName;
  readonly email: EmailAddress;
  readonly password: NewPassword;
}

export class CreateFirstAdmin {
  constructor(
    private readonly users: PlatformUsers,
    private readonly hasher: PasswordHasher,
  ) {}

  /** Returns false, and changes nothing, if there is already a platform admin. */
  async execute({ name, email, password }: FirstAdmin): Promise<boolean> {
    const passwordHash = await this.hasher.hash(password);
    return this.users.addFirstAdmin(
      {
        id: PlatformUserId.generate(),
        name,
        email,
        status: "active",
        role: "platform-admin",
      },
      passwordHash,
    );
  }
}
