import { createHash, randomBytes } from "node:crypto";
import { SESSION_SECRET_BYTES } from "./constants/limits.js";
import { SecretText } from "./secret-text.js";

export class SessionSecretHash extends SecretText {
  readonly #isSessionSecretHash = true;

  // A fast hash is enough, because the secret is too random to guess.
  static of(secret: SessionSecret): SessionSecretHash {
    return new SessionSecretHash(
      createHash("sha256").update(secret.reveal()).digest("hex"),
    );
  }
}

export class SessionSecret extends SecretText {
  readonly #isSessionSecret = true;

  static generate(): SessionSecret {
    return new SessionSecret(
      randomBytes(SESSION_SECRET_BYTES).toString("base64url"),
    );
  }
}
