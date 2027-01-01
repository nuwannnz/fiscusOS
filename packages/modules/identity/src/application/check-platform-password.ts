import type { EmailAddress } from "../domain/value-objects/email-address.js";
import { NetworkAddress } from "../domain/value-objects/network-address.js";
import { Password } from "../domain/value-objects/password.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { PasswordHasher } from "./password-hasher.js";
import type { PlatformUsers } from "./platform-users.js";
import type { SignInAttempts } from "./sign-in-attempts.js";

export { NetworkAddress, Password };

export type PasswordRefusal = "failed" | "too_soon";

/**
 * For signing in, and for asking again before a sensitive action. Both count
 * the same attempts, so a stolen session gives no extra guesses.
 */
export class CheckPlatformPassword {
  constructor(
    private readonly users: PlatformUsers,
    private readonly hasher: PasswordHasher,
    private readonly attempts: SignInAttempts,
  ) {}

  /** Refuses without saying why, and as soon for an unknown user as for a known one. */
  async execute(
    email: EmailAddress,
    password: Password,
    address: NetworkAddress,
  ): Promise<PlatformUserId | PasswordRefusal> {
    if (!(await this.attempts.start(email, address))) return "too_soon";

    const credentials = await this.users.findCredentials(email);
    const isCorrect = await this.hasher.verify(
      password,
      credentials?.passwordHash,
    );
    if (!credentials || !isCorrect || credentials.status !== "active") {
      return "failed";
    }

    await this.attempts.succeed(email, address);
    return credentials.userId;
  }
}
