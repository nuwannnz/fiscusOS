import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { PasswordHash } from "../domain/value-objects/password-hash.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { NewPlatformSession } from "./platform-sessions.js";
import type { PlatformCredentials } from "./platform-users.js";
import {
  EmailAddress,
  Password,
  SignInPlatformUser,
} from "./sign-in-platform-user.js";
import { fakeHasher } from "./test/helpers/fake-hasher.js";

const ACTIVE: PlatformCredentials = {
  userId: PlatformUserId.generate(),
  status: "active",
  passwordHash: PasswordHash.from("$argon2id$right"),
};

const signIn = async (
  password: string,
  credentials: PlatformCredentials | undefined,
) => {
  const sessions: NewPlatformSession[] = [];
  const verify = vi.fn(fakeHasher.verify);
  const result = await new SignInPlatformUser(
    { findCredentials: async () => credentials, addFirstAdmin: vi.fn() },
    { add: async (session) => void sessions.push(session) },
    { ...fakeHasher, verify },
  ).execute(EmailAddress.from("ada@example.com"), Password.from(password));
  return { result, sessions, verify };
};

describe("SignInPlatformUser", () => {
  it("starts a session, and stores only the hash of the secret it returns", async () => {
    const { result, sessions } = await signIn("right", ACTIVE);

    const [id, secret = ""] = result?.token.reveal().split(".") ?? [];
    expect(result?.userId).toBe(ACTIVE.userId);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.userId).toBe(ACTIVE.userId);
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

    expect(first.result?.token.reveal()).not.toBe(
      second.result?.token.reveal(),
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
    "returns nothing for %s, after the same password check",
    async (_reason, password, credentials) => {
      const { result, sessions, verify } = await signIn(password, credentials);

      expect(result).toBeUndefined();
      expect(sessions).toEqual([]);
      expect(verify).toHaveBeenCalledOnce();
    },
  );
});
