import { describe, expect, it, vi } from "vitest";
import type { PlatformUser } from "../domain/platform-user.js";
import { OneTimeSecretHash } from "../domain/value-objects/one-time-secret.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { PlatformUserName } from "../domain/value-objects/platform-user-name.js";
import type { PlatformEmails } from "./platform-emails.js";
import type { PlatformPasswords } from "./platform-passwords.js";
import {
  EmailAddress,
  NetworkAddress,
  RequestPasswordReset,
} from "./request-password-reset.js";

const EMAIL = EmailAddress.from("ada@example.com");
const ADDRESS = NetworkAddress.from("192.0.2.1");

const ADA: PlatformUser = {
  id: PlatformUserId.generate(),
  name: PlatformUserName.from("Ada"),
  email: EMAIL,
  status: "active",
  role: "platform-staff",
};

const setUp = (user: PlatformUser | undefined) => {
  const addResetLink = vi.fn<PlatformPasswords["addResetLink"]>(
    async () => user,
  );
  const sendPasswordReset = vi.fn<PlatformEmails["sendPasswordReset"]>(
    async () => true,
  );
  const start = vi.fn(async () => false);
  const request = new RequestPasswordReset(
    { addResetLink },
    { sendPasswordReset },
    { start },
  );
  return { request, addResetLink, sendPasswordReset, start };
};

describe("RequestPasswordReset", () => {
  it("emails the user a link, and stores only the hash of its secret", async () => {
    const { request, addResetLink, sendPasswordReset } = setUp(ADA);

    await request.send(EMAIL);

    const [to, secret] = sendPasswordReset.mock.lastCall ?? [];
    expect(to).toBe(ADA);
    const [email, hash] = addResetLink.mock.lastCall ?? [];
    expect(email).toBe(EMAIL);
    expect(hash?.reveal()).toBe(
      secret && OneTimeSecretHash.of(secret).reveal(),
    );
  });

  it("sends nothing when no active user has the address", async () => {
    const { request, sendPasswordReset } = setUp(undefined);

    await request.send(EMAIL);

    expect(sendPasswordReset).not.toHaveBeenCalled();
  });

  it("counts the request, without looking for the user", async () => {
    const { request, addResetLink, start } = setUp(ADA);

    expect(await request.isAllowed(EMAIL, ADDRESS)).toBe(false);

    expect(start).toHaveBeenCalledWith(EMAIL, ADDRESS);
    expect(addResetLink).not.toHaveBeenCalled();
  });
});
