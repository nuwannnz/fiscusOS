import { inspect } from "node:util";
import { REDACTED } from "./constants/redacted.js";

export abstract class SecretText {
  readonly #value: string;

  protected constructor(value: string) {
    this.#value = value;
  }

  reveal(): string {
    return this.#value;
  }

  toString(): string {
    return REDACTED;
  }

  toJSON(): string {
    return REDACTED;
  }

  [inspect.custom](): string {
    return REDACTED;
  }
}
