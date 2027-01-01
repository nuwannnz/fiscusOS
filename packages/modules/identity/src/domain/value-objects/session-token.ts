import type { SessionId } from "./session-id.js";
import { SecretText } from "./secret-text.js";
import type { SessionSecret } from "./session-secret.js";

/** What the browser holds: which session it is, and proof that it owns it. */
export class SessionToken extends SecretText {
  readonly #isSessionToken = true;

  static of(id: SessionId, secret: SessionSecret): SessionToken {
    return new SessionToken(`${id}.${secret.reveal()}`);
  }
}
