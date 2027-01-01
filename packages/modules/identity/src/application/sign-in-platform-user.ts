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
import type {
  CheckPlatformPassword,
  PasswordRefusal,
} from "./check-platform-password.js";
import type { PlatformSessions } from "./platform-sessions.js";

export { EmailAddress, InvalidValueError, NetworkAddress, Password };

export interface PlatformSignIn {
  readonly userId: PlatformUserId;
  readonly token: SessionToken;
}

export type SignInRefusal = PasswordRefusal;

export class SignInPlatformUser {
  constructor(
    private readonly checkPassword: CheckPlatformPassword,
    private readonly sessions: PlatformSessions,
  ) {}

  async execute(
    email: EmailAddress,
    password: Password,
    address: NetworkAddress,
  ): Promise<PlatformSignIn | SignInRefusal> {
    const checked = await this.checkPassword.execute(email, password, address);
    if (typeof checked === "string") return checked;

    const id = SessionId.generate();
    const secret = SessionSecret.generate();
    const { userId, passwordHash } = checked;
    const isAdded = await this.sessions.add({
      id,
      userId,
      secretHash: SessionSecretHash.of(secret),
      passwordHash,
    });
    if (!isAdded) return "failed";
    return { userId, token: SessionToken.of(id, secret) };
  }
}
