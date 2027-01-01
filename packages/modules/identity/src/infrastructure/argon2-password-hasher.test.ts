import { describe, expect, it } from "vitest";
import { NewPassword, Password } from "../domain/value-objects/password.js";
import { PasswordHash } from "../domain/value-objects/password-hash.js";
import { Argon2PasswordHasher } from "./argon2-password-hasher.js";
import { REFERENCE_HASH } from "./test/constants/reference-hash.js";

describe("Argon2PasswordHasher", () => {
  const hasher = new Argon2PasswordHasher();
  const text = "correct horse battery";

  it("makes an Argon2id hash that only the same password matches", async () => {
    const hash = await hasher.hash(NewPassword.from(text));

    expect(hash.reveal()).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(hash.reveal()).not.toContain(text);
    expect(await hasher.verify(Password.from(text), hash)).toBe(true);
    expect(await hasher.verify(Password.from(`${text}!`), hash)).toBe(false);
  });

  it("gives the same password a different hash each time", async () => {
    const [first, second] = await Promise.all([
      hasher.hash(NewPassword.from(text)),
      hasher.hash(NewPassword.from(text)),
    ]);

    expect(first.reveal()).not.toBe(second.reveal());
  });

  it("matches the reference implementation, at the cost in the hash", async () => {
    const hash = PasswordHash.from(REFERENCE_HASH);

    expect(await hasher.verify(Password.from("password"), hash)).toBe(true);
    expect(await hasher.verify(Password.from("Password"), hash)).toBe(false);
  });

  it("returns false without a hash", async () => {
    expect(await hasher.verify(Password.from(text), undefined)).toBe(false);
  });

  it("fails for a damaged hash without repeating it", async () => {
    await expect(
      hasher.verify(
        Password.from(text),
        PasswordHash.from("$argon2id$damaged"),
      ),
    ).rejects.toThrow("A stored password hash cannot be read.");
  });
});
