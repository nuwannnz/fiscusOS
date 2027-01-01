import { expect, it, vi } from "vitest";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import {
  AcceptPlatformInvitation,
  NewPassword,
  OneTimeSecret,
} from "./accept-platform-invitation.js";
import type { PlatformInvitations } from "./platform-invitations.js";
import { fakeHasher } from "./test/helpers/fake-hasher.js";

const PASSWORD = NewPassword.from("correct horse battery");

const setUp = (isOpen: boolean) => {
  const userId = PlatformUserId.generate();
  const accept = vi.fn<PlatformInvitations["accept"]>(async () => userId);
  const hash = vi.fn(fakeHasher.hash);
  const acceptInvitation = new AcceptPlatformInvitation(
    { add: vi.fn(), renew: vi.fn(), isOpen: async () => isOpen, accept },
    { ...fakeHasher, hash },
  );
  return { acceptInvitation, accept, hash, userId };
};

it("stores the hash of the password that the invited user chose", async () => {
  const { acceptInvitation, accept, userId } = setUp(true);

  expect(
    await acceptInvitation.execute(OneTimeSecret.generate(), PASSWORD),
  ).toBe(userId);
  expect(accept.mock.lastCall?.[1].reveal()).toBe(
    "$argon2id$correct horse battery",
  );
});

it("does not spend time on a password when the link does not work", async () => {
  const { acceptInvitation, accept, hash } = setUp(false);

  expect(
    await acceptInvitation.execute(OneTimeSecret.generate(), PASSWORD),
  ).toBeUndefined();
  expect(hash).not.toHaveBeenCalled();
  expect(accept).not.toHaveBeenCalled();
});
