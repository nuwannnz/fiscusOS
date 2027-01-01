import { expect, it } from "vitest";
import { InvalidValueError } from "./invalid-value-error.js";
import { SessionId } from "./session-id.js";
import { SessionSecret } from "./session-secret.js";
import { SessionToken } from "./session-token.js";

const VALID = SessionToken.of(
  SessionId.generate(),
  SessionSecret.generate(),
).reveal();

it("reads back what the browser was given", () => {
  const { id, secret } = SessionToken.from(VALID);

  expect(`${id}.${secret.reveal()}`).toBe(VALID);
});

it.each([
  ["empty text", ""],
  ["only an ID", VALID.slice(0, 36)],
  ["an ID that is not a UUID", `one${VALID.slice(36)}`],
  ["a short secret", VALID.slice(0, -1)],
  ["more after the secret", `${VALID}.more`],
])("refuses %s", (_name, text) => {
  expect(() => SessionToken.from(text)).toThrow(InvalidValueError);
});
