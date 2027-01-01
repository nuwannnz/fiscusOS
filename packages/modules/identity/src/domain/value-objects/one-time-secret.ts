import { createHash, randomBytes } from "node:crypto";
import { SECRET_BYTES } from "./constants/limits.js";
import { SECRET_PATTERN } from "./constants/patterns.js";
import { InvalidValueError } from "./invalid-value-error.js";
import { SecretText } from "./secret-text.js";

/** The secret in an emailed link. Whoever holds it can use the link. */
export class OneTimeSecret extends SecretText {
  readonly #isOneTimeSecret = true;

  static generate(): OneTimeSecret {
    return new OneTimeSecret(randomBytes(SECRET_BYTES).toString("base64url"));
  }

  static from(text: string): OneTimeSecret {
    if (!SECRET_PATTERN.test(text)) {
      throw new InvalidValueError("Expected the secret of a link.");
    }
    return new OneTimeSecret(text);
  }
}

export class OneTimeSecretHash extends SecretText {
  readonly #isOneTimeSecretHash = true;

  // A fast hash is enough, because the secret is too random to guess.
  static of(secret: OneTimeSecret): OneTimeSecretHash {
    return new OneTimeSecretHash(
      createHash("sha256").update(secret.reveal()).digest("hex"),
    );
  }
}
