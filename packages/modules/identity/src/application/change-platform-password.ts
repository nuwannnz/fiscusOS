import type { NewPassword } from "../domain/value-objects/password.js";
import type { SessionId } from "../domain/value-objects/session-id.js";
import type { PasswordHasher } from "./password-hasher.js";
import type {
  CheckedPassword,
  PlatformPasswords,
} from "./platform-passwords.js";

export class ChangePlatformPassword {
  constructor(
    private readonly passwords: Pick<PlatformPasswords, "change">,
    private readonly hasher: PasswordHasher,
  ) {}

  /**
   * Returns false, and changes nothing, if the checked password was replaced in
   * the meantime.
   */
  async execute(
    checked: CheckedPassword,
    password: NewPassword,
    keptSession: SessionId,
  ): Promise<boolean> {
    return this.passwords.change(
      checked,
      await this.hasher.hash(password),
      keptSession,
    );
  }
}
