import { randomBytes } from "node:crypto";
import { SESSION_SECRET_BYTES } from "./constants/limits.js";
import { SESSION_SECRET_PATTERN } from "./constants/patterns.js";
import { InvalidValueError } from "./invalid-value-error.js";
import { SecretText } from "./secret-text.js";

/** Turns a session's secret into its next one. Useless without that secret. */
export class RotationSalt extends SecretText {
  readonly #isRotationSalt = true;

  static generate(): RotationSalt {
    return new RotationSalt(
      randomBytes(SESSION_SECRET_BYTES).toString("base64url"),
    );
  }

  static from(text: string): RotationSalt {
    if (!SESSION_SECRET_PATTERN.test(text)) {
      throw new InvalidValueError("Expected a rotation salt.");
    }
    return new RotationSalt(text);
  }
}
