import { expect, it, vi } from "vitest";
import { NewPassword } from "../domain/value-objects/password.js";
import { PasswordHash } from "../domain/value-objects/password-hash.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { SessionId } from "../domain/value-objects/session-id.js";
import { ChangePlatformPassword } from "./change-platform-password.js";
import type { PlatformPasswords } from "./platform-passwords.js";

import { fakeHasher } from "./test/helpers/fake-hasher.js";

it.each([true, false])(
  "replaces only the password that was checked, and keeps this session: %s",
  async (isChanged) => {
    const change = vi.fn<PlatformPasswords["change"]>(async () => isChanged);
    const checked = {
      userId: PlatformUserId.generate(),
      passwordHash: PasswordHash.from("$argon2id$old"),
    };
    const sessionId = SessionId.generate();

    const result = await new ChangePlatformPassword(
      { change },
      fakeHasher,
    ).execute(checked, NewPassword.from("a brand new password"), sessionId);

    expect(result).toBe(isChanged);
    const [before, after, kept] = change.mock.lastCall ?? [];
    expect(before).toBe(checked);
    expect(after?.reveal()).toBe("$argon2id$a brand new password");
    expect(kept).toBe(sessionId);
  },
);
