import { MAXIMUM_NAME_LENGTH } from "./constants/limits.js";
import { CONTROL_CHARACTER } from "./constants/patterns.js";
import { InvalidValueError } from "./invalid-value-error.js";

export class PlatformUserName {
  readonly #value: string;

  private constructor(value: string) {
    this.#value = value;
  }

  static from(text: string): PlatformUserName {
    const value = text.trim();
    if (
      value === "" ||
      value.length > MAXIMUM_NAME_LENGTH ||
      CONTROL_CHARACTER.test(value)
    ) {
      throw new InvalidValueError(
        `Use a name of 1 to ${MAXIMUM_NAME_LENGTH} characters, on one line.`,
      );
    }
    return new PlatformUserName(value);
  }

  toString(): string {
    return this.#value;
  }
}
