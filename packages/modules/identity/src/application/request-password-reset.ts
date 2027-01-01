import { EmailAddress } from "../domain/value-objects/email-address.js";
import { NetworkAddress } from "../domain/value-objects/network-address.js";
import {
  OneTimeSecret,
  OneTimeSecretHash,
} from "../domain/value-objects/one-time-secret.js";
import type { PlatformEmails } from "./platform-emails.js";
import type { PlatformPasswords } from "./platform-passwords.js";
import type { SignInAttempts } from "./sign-in-attempts.js";

export { EmailAddress, NetworkAddress };

/**
 * In two steps, so that a caller can be answered between them. How long `send`
 * takes tells whether the address belongs to a user.
 */
export class RequestPasswordReset {
  constructor(
    private readonly passwords: Pick<PlatformPasswords, "addResetLink">,
    private readonly emails: Pick<PlatformEmails, "sendPasswordReset">,
    /** Counted apart from signing in, so that neither keeps a user from the other. */
    private readonly requests: Pick<SignInAttempts, "start">,
  ) {}

  /** Returns false if it is too soon for another request. */
  isAllowed(email: EmailAddress, address: NetworkAddress): Promise<boolean> {
    return this.requests.start(email, address);
  }

  /** Sends nothing if no active user has the address. */
  async send(email: EmailAddress): Promise<void> {
    const secret = OneTimeSecret.generate();
    const user = await this.passwords.addResetLink(
      email,
      OneTimeSecretHash.of(secret),
    );
    if (user) await this.emails.sendPasswordReset(user, secret);
  }
}
