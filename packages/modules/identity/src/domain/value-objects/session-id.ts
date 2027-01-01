import { randomUUID } from "node:crypto";

export class SessionId {
  readonly #value: string;

  private constructor(value: string) {
    this.#value = value;
  }

  static generate(): SessionId {
    return new SessionId(randomUUID());
  }

  toString(): string {
    return this.#value;
  }
}
