import { MAXIMUM_EMAIL_LENGTH } from "./constants/limits.js";
import { EMAIL_PATTERN } from "./constants/patterns.js";
import { InvalidValueError } from "./invalid-value-error.js";

export class EmailAddress {
  readonly #value: string;

  private constructor(value: string) {
    this.#value = value;
  }

  static from(text: string): EmailAddress {
    const value = text.trim().toLowerCase();
    if (value.length > MAXIMUM_EMAIL_LENGTH || !EMAIL_PATTERN.test(value)) {
      throw new InvalidValueError(
        "Use a valid email address, such as name@example.com.",
      );
    }
    return new EmailAddress(value);
  }

  toString(): string {
    return this.#value;
  }
}
