import { EmailAddress } from "../domain/value-objects/email-address.js";
import { InvalidValueError } from "../domain/value-objects/invalid-value-error.js";
import { NetworkAddress } from "../domain/value-objects/network-address.js";
import { Password } from "../domain/value-objects/password.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { SessionId } from "../domain/value-objects/session-id.js";
import {
  SessionSecret,
  SessionSecretHash,
} from "../domain/value-objects/session-secret.js";
import { SessionToken } from "../domain/value-objects/session-token.js";
import type { PasswordHasher } from "./password-hasher.js";
import type { PlatformSessions } from "./platform-sessions.js";
import type { PlatformUsers } from "./platform-users.js";
import type { SignInAttempts } from "./sign-in-attempts.js";

export { EmailAddress, InvalidValueError, NetworkAddress, Password };

export interface PlatformSignIn {
  readonly userId: PlatformUserId;
  readonly token: SessionToken;
}

export type SignInRefusal = "failed" | "too_soon";

export class SignInPlatformUser {
  constructor(
    private readonly users: PlatformUsers,
    private readonly sessions: PlatformSessions,
    private readonly hasher: PasswordHasher,
    private readonly attempts: SignInAttempts,
  ) {}

  /** Refuses without saying why, and as soon for an unknown user as for a known one. */
  async execute(
    email: EmailAddress,
    password: Password,
    address: NetworkAddress,
  ): Promise<PlatformSignIn | SignInRefusal> {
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
    const { userId } = credentials;
    const id = SessionId.generate();
    const secret = SessionSecret.generate();
    await this.sessions.add({
      id,
      userId,
      secretHash: SessionSecretHash.of(secret),
    });
    return { userId, token: SessionToken.of(id, secret) };
  }
}
