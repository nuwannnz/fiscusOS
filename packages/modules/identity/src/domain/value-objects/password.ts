import { MINIMUM_PASSWORD_LENGTH } from "./constants/limits.js";
import { InvalidValueError } from "./invalid-value-error.js";
import { SecretText } from "./secret-text.js";

/** A password as typed, such as at sign-in. It may break today's rules. */
export class Password extends SecretText {
  protected constructor(text: string) {
    // Keyboards can send the same character in different forms.
    super(text.normalize("NFC"));
  }

  static from(text: string): Password {
    return new Password(text);
  }
}

/** A password that may be stored for a user. */
export class NewPassword extends Password {
  readonly #isNew = true;

  static override from(text: string): NewPassword {
    const password = new NewPassword(text);
    if ([...password.reveal()].length < MINIMUM_PASSWORD_LENGTH) {
      throw new InvalidValueError(
        `Use a password of at least ${MINIMUM_PASSWORD_LENGTH} characters.`,
      );
    }
    return password;
  }
}
