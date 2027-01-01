import { PASSWORD_HASH_PATTERN } from "./constants/patterns.js";
import { InvalidValueError } from "./invalid-value-error.js";
import { SecretText } from "./secret-text.js";

export class PasswordHash extends SecretText {
  readonly #isPasswordHash = true;

  static from(text: string): PasswordHash {
    if (!PASSWORD_HASH_PATTERN.test(text)) {
      throw new InvalidValueError("Expected an Argon2id password hash.");
    }
    return new PasswordHash(text);
  }
}
