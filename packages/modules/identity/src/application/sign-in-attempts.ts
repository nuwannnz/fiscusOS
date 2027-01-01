import type { EmailAddress } from "../domain/value-objects/email-address.js";
import type { NetworkAddress } from "../domain/value-objects/network-address.js";

export interface SignInAttempts {
  /**
   * Counts an attempt before the password is checked, so that parallel ones
   * cannot pass together. Returns false, and counts nothing, if it is too soon.
   */
  start(email: EmailAddress, address: NetworkAddress): Promise<boolean>;
  /**
   * Forgets the account's attempts and this one of the network address, and
   * remembers that the account signed in from there.
   */
  succeed(email: EmailAddress, address: NetworkAddress): Promise<void>;
}
