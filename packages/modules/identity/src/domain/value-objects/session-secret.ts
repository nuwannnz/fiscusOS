import { createHash, createHmac, randomBytes } from "node:crypto";
import { SESSION_SECRET_BYTES } from "./constants/limits.js";
import {
  SESSION_SECRET_HASH_PATTERN,
  SESSION_SECRET_PATTERN,
} from "./constants/patterns.js";
import { InvalidValueError } from "./invalid-value-error.js";
import type { RotationSalt } from "./rotation-salt.js";
import { SecretText } from "./secret-text.js";

export class SessionSecretHash extends SecretText {
  readonly #isSessionSecretHash = true;

  // A fast hash is enough, because the secret is too random to guess.
  static of(secret: SessionSecret): SessionSecretHash {
    return new SessionSecretHash(
      createHash("sha256").update(secret.reveal()).digest("hex"),
    );
  }

  static from(text: string): SessionSecretHash {
    if (!SESSION_SECRET_HASH_PATTERN.test(text)) {
      throw new InvalidValueError("Expected the hash of a session secret.");
    }
    return new SessionSecretHash(text);
  }

  equals(other: SessionSecretHash): boolean {
    return this.reveal() === other.reveal();
  }
}

export class SessionSecret extends SecretText {
  readonly #isSessionSecret = true;

  static generate(): SessionSecret {
    return new SessionSecret(
      randomBytes(SESSION_SECRET_BYTES).toString("base64url"),
    );
  }

  static from(text: string): SessionSecret {
    if (!SESSION_SECRET_PATTERN.test(text)) {
      throw new InvalidValueError("Expected a session secret.");
    }
    return new SessionSecret(text);
  }
  /**
   * The same next secret each time, so that it can be sent again although only
   * its hash is stored.
   */
  next(salt: RotationSalt): SessionSecret {
    return new SessionSecret(
      createHmac("sha256", this.reveal())
        .update(salt.reveal())
        .digest("base64url"),
    );
  }
}
