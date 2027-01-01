import { expect, it, vi } from "vitest";
import type { PlatformPasswords } from "./platform-passwords.js";
import {
  EmailAddress,
  NewPassword,
  ResetAdminPassword,
} from "./reset-admin-password.js";
import { fakeHasher } from "./test/helpers/fake-hasher.js";

it.each([true, false])(
  "stores the hash of the new password, and reports whether it did: %s",
  async (isReset) => {
    const resetAdmin = vi.fn<PlatformPasswords["resetAdmin"]>(
      async () => isReset,
    );
    const email = EmailAddress.from("ada@example.com");

    expect(
      await new ResetAdminPassword({ resetAdmin }, fakeHasher).execute(
        email,
        NewPassword.from("correct horse battery"),
      ),
    ).toBe(isReset);

    const [changed, hash] = resetAdmin.mock.lastCall ?? [];
    expect(changed).toBe(email);
    expect(hash?.reveal()).toBe("$argon2id$correct horse battery");
  },
);
