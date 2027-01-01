import { inspect } from "node:util";
import { describe, expect, it } from "vitest";
import { EmailAddress } from "./email-address.js";
import { OneTimeSecret } from "./one-time-secret.js";
import { NewPassword, Password } from "./password.js";
import { PasswordHash } from "./password-hash.js";
import { PlatformUserId } from "./platform-user-id.js";
import { PlatformUserName } from "./platform-user-name.js";
import { SessionId } from "./session-id.js";
import { SessionSecret, SessionSecretHash } from "./session-secret.js";
import { SessionToken } from "./session-token.js";

describe("NewPassword", () => {
  it("accepts 15 characters without any mix, and keeps its spaces", () => {
    expect(NewPassword.from(" aaaaaaaaaaaaa ").reveal()).toBe(
      " aaaaaaaaaaaaa ",
    );
  });

  it("refuses 14 characters without repeating them", () => {
    expect(() => NewPassword.from("a".repeat(14))).toThrow(
      "Use a password of at least 15 characters.",
    );
  });

  it("counts an emoji as one character", () => {
    expect(() => NewPassword.from("😀".repeat(14))).toThrow();
    expect(() => NewPassword.from("😀".repeat(15))).not.toThrow();
  });
});

describe("Password", () => {
  it("accepts a short password, which sign-in must be able to refuse", () => {
    expect(Password.from("short").reveal()).toBe("short");
  });

  it("is the same however the keyboard sends an accent", () => {
    expect(Password.from("e\u0301").reveal()).toBe(
      Password.from("\u00e9").reveal(),
    );
  });
});

describe("secret values", () => {
  const secret = SessionSecret.generate();

  it.each([
    ["Password", Password.from("a secret value")],
    ["NewPassword", NewPassword.from("a long secret value")],
    ["PasswordHash", PasswordHash.from("$argon2id$a secret value")],
    ["OneTimeSecret", OneTimeSecret.generate()],
    ["SessionSecret", secret],
    ["SessionSecretHash", SessionSecretHash.of(secret)],
    ["SessionToken", SessionToken.of(SessionId.generate(), secret)],
  ])(
    "%s does not show itself as text, JSON or when inspected",
    (_name, value) => {
      expect(`${value}`).toBe("[REDACTED]");
      expect(JSON.stringify({ value })).toBe('{"value":"[REDACTED]"}');
      expect(inspect({ value })).toBe("{ value: [REDACTED] }");
    },
  );
});

describe("PasswordHash", () => {
  it("refuses a plain password without repeating it", () => {
    expect(() => PasswordHash.from("a plain password")).toThrow(
      "Expected an Argon2id password hash.",
    );
  });
});

describe("SessionSecret", () => {
  it("has 256 random bits, and differs each time", () => {
    const secrets = [SessionSecret.generate(), SessionSecret.generate()].map(
      (secret) => secret.reveal(),
    );

    expect(secrets[0]).toMatch(/^[\w-]{43}$/);
    expect(secrets[0]).not.toBe(secrets[1]);
  });
});

describe("EmailAddress", () => {
  it("ignores case and surrounding spaces", () => {
    expect(EmailAddress.from(" Ada@Example.COM ").toString()).toBe(
      "ada@example.com",
    );
  });

  it.each([
    "",
    "ada",
    "@example.com",
    "ada@",
    "ada@@example.com",
    "ada b@example.com",
    "ada\0@example.com",
    `${"a".repeat(250)}@example.com`,
  ])("refuses '%s'", (text) => {
    expect(() => EmailAddress.from(text)).toThrow(
      "Use a valid email address, such as name@example.com.",
    );
  });
});

describe("PlatformUserName", () => {
  it("removes surrounding spaces", () => {
    expect(PlatformUserName.from(" Ada Lovelace ").toString()).toBe(
      "Ada Lovelace",
    );
  });

  it.each(["", "  ", "Ada\nLovelace", "Ada\0", "a".repeat(101)])(
    "refuses '%s'",
    (text) => {
      expect(() => PlatformUserName.from(text)).toThrow(
        "Use a name of 1 to 100 characters, on one line.",
      );
    },
  );
});

describe("PlatformUserId", () => {
  it("accepts an ID it made, and refuses other text", () => {
    const id = PlatformUserId.generate().toString();

    expect(PlatformUserId.from(id).toString()).toBe(id);
    expect(() => PlatformUserId.from("1")).toThrow("Expected a UUID.");
  });
});
