import { expect, it, vi } from "vitest";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { PlatformPasswords } from "./platform-passwords.js";
import {
  NewPassword,
  OneTimeSecret,
  ResetPlatformPassword,
} from "./reset-platform-password.js";
import { fakeHasher } from "./test/helpers/fake-hasher.js";

const PASSWORD = NewPassword.from("correct horse battery");

const setUp = (isOpen: boolean) => {
  const userId = PlatformUserId.generate();
  const reset = vi.fn<PlatformPasswords["reset"]>(async () => userId);
  const hash = vi.fn(fakeHasher.hash);
  const resetPassword = new ResetPlatformPassword(
    { isResetOpen: async () => isOpen, reset },
    { ...fakeHasher, hash },
  );
  return { resetPassword, reset, hash, userId };
};

it("stores the hash of the new password", async () => {
  const { resetPassword, reset, userId } = setUp(true);

  expect(await resetPassword.execute(OneTimeSecret.generate(), PASSWORD)).toBe(
    userId,
  );
  expect(reset.mock.lastCall?.[1].reveal()).toBe(
    "$argon2id$correct horse battery",
  );
});

it("does not spend time on a password when the link does not work", async () => {
  const { resetPassword, reset, hash } = setUp(false);

  expect(
    await resetPassword.execute(OneTimeSecret.generate(), PASSWORD),
  ).toBeUndefined();
  expect(hash).not.toHaveBeenCalled();
  expect(reset).not.toHaveBeenCalled();
});
