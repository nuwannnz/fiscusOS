import { randomUUID } from "node:crypto";
import { UUID_PATTERN } from "./constants/patterns.js";
import { InvalidValueError } from "./invalid-value-error.js";

export class SessionId {
  readonly #value: string;

  private constructor(value: string) {
    this.#value = value;
  }

  static generate(): SessionId {
    return new SessionId(randomUUID());
  }

  static from(text: string): SessionId {
    if (!UUID_PATTERN.test(text)) {
      throw new InvalidValueError("Expected a UUID.");
    }
    return new SessionId(text);
  }

  toString(): string {
    return this.#value;
  }
}
