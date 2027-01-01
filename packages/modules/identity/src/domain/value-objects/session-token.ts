import { SecretText } from "./secret-text.js";
import { SessionId } from "./session-id.js";
import { SessionSecret } from "./session-secret.js";

/** What the browser holds: which session it is, and proof that it owns it. */
export class SessionToken extends SecretText {
  private constructor(
    readonly id: SessionId,
    readonly secret: SessionSecret,
  ) {
    super(`${id}.${secret.reveal()}`);
  }

  static of(id: SessionId, secret: SessionSecret): SessionToken {
    return new SessionToken(id, secret);
  }

  static from(text: string): SessionToken {
    const [id = "", ...secret] = text.split(".");
    return new SessionToken(
      SessionId.from(id),
      SessionSecret.from(secret.join(".")),
    );
  }
}
