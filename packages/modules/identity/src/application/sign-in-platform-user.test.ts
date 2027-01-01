import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { PasswordHash } from "../domain/value-objects/password-hash.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { CheckPlatformPassword } from "./check-platform-password.js";
import type { NewPlatformSession } from "./platform-sessions.js";
import type { PlatformCredentials } from "./platform-users.js";
import {
  EmailAddress,
  NetworkAddress,
  Password,
  SignInPlatformUser,
} from "./sign-in-platform-user.js";
import { fakeHasher } from "./test/helpers/fake-hasher.js";

const ACTIVE: PlatformCredentials = {
  userId: PlatformUserId.generate(),
  status: "active",
  passwordHash: PasswordHash.from("$argon2id$right"),
};

const EMAIL = EmailAddress.from("ada@example.com");
const ADDRESS = NetworkAddress.from("192.0.2.1");

const signIn = async (
  password: string,
  credentials: PlatformCredentials | undefined,
  { isAllowed = true, isAdded = true } = {},
) => {
  const sessions: NewPlatformSession[] = [];
  const verify = vi.fn(fakeHasher.verify);
  const attempts = {
    start: vi.fn(async () => isAllowed),
    succeed: vi.fn(async () => {}),
  };
  const result = await new SignInPlatformUser(
    new CheckPlatformPassword(
      { findCredentials: async () => credentials, addFirstAdmin: vi.fn() },
      { ...fakeHasher, verify },
      attempts,
    ),
    {
      add: async (session) => {
        sessions.push(session);
        return isAdded;
      },
      list: vi.fn(),
      use: vi.fn(),
      end: vi.fn(),
    },
  ).execute(EMAIL, Password.from(password), ADDRESS);
  const signedIn = typeof result === "string" ? undefined : result;
  return { result, signedIn, sessions, verify, attempts };
};

describe("SignInPlatformUser", () => {
  it("starts a session, and stores only the hash of the secret it returns", async () => {
    const { signedIn, sessions, attempts } = await signIn("right", ACTIVE);

    const [id, secret = ""] = signedIn?.token.reveal().split(".") ?? [];
    expect(signedIn?.userId).toBe(ACTIVE.userId);
    expect(attempts.start).toHaveBeenCalledWith(EMAIL, ADDRESS);
    expect(attempts.succeed).toHaveBeenCalledWith(EMAIL, ADDRESS);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.userId).toBe(ACTIVE.userId);
    expect(sessions[0]?.passwordHash).toBe(ACTIVE.passwordHash);
    expect(sessions[0]?.id.toString()).toBe(id);
    expect(sessions[0]?.secretHash.reveal()).toBe(
      createHash("sha256").update(secret).digest("hex"),
    );
  });

  it("starts a different session each time", async () => {
    const [first, second] = await Promise.all([
      signIn("right", ACTIVE),
      signIn("right", ACTIVE),
    ]);

    expect(first.signedIn?.token.reveal()).not.toBe(
      second.signedIn?.token.reveal(),
    );
  });

  it.each([
    ["a wrong password", "wrong", ACTIVE],
    [
      "a deactivated user",
      "right",
      { ...ACTIVE, status: "deactivated" } as const,
    ],
    ["an unknown email address", "right", undefined],
  ])(
    "refuses %s, after the same password check",
    async (_reason, password, credentials) => {
      const { result, sessions, verify, attempts } = await signIn(
        password,
        credentials,
      );

      expect(result).toBe("failed");
      expect(attempts.succeed).not.toHaveBeenCalled();
      expect(sessions).toEqual([]);
      expect(verify).toHaveBeenCalledOnce();
    },
  );

  it("fails when the password is replaced while it is checked", async () => {
    const { result } = await signIn("right", ACTIVE, { isAdded: false });

    expect(result).toBe("failed");
  });

  it("does not check the password of an attempt that comes too soon", async () => {
    const { result, sessions, verify } = await signIn("right", ACTIVE, {
      isAllowed: false,
    });

    expect(result).toBe("too_soon");
    expect(sessions).toEqual([]);
    expect(verify).not.toHaveBeenCalled();
  });
});
