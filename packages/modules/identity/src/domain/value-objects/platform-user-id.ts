import { randomUUID } from "node:crypto";
import { UUID_PATTERN } from "./constants/patterns.js";
import { InvalidValueError } from "./invalid-value-error.js";

export class PlatformUserId {
  readonly #value: string;

  private constructor(value: string) {
    this.#value = value;
  }

  static generate(): PlatformUserId {
    return new PlatformUserId(randomUUID());
  }

  static from(text: string): PlatformUserId {
    if (!UUID_PATTERN.test(text)) {
      throw new InvalidValueError("Expected a UUID.");
    }
    return new PlatformUserId(text);
  }

  toString(): string {
    return this.#value;
  }
}
