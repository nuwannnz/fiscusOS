import { describe, expect, it, vi } from "vitest";
import type { PlatformUser } from "../domain/platform-user.js";
import { OneTimeSecretHash } from "../domain/value-objects/one-time-secret.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import {
  EmailAddress,
  InvitePlatformUser,
  PlatformUserName,
} from "./invite-platform-user.js";
import type { PlatformEmails } from "./platform-emails.js";
import type { PlatformInvitations } from "./platform-invitations.js";

const INVITEE = {
  name: PlatformUserName.from("Grace"),
  email: EmailAddress.from("grace@example.com"),
  role: "platform-staff",
} as const;

const USER: PlatformUser = {
  ...INVITEE,
  id: PlatformUserId.generate(),
  status: "invited",
};

const setUp = (isSent = true) => {
  const add = vi.fn<PlatformInvitations["add"]>(async () => true);
  const renew = vi.fn<PlatformInvitations["renew"]>(async () => USER);
  const sendInvitation = vi.fn<PlatformEmails["sendInvitation"]>(
    async () => isSent,
  );
  const invite = new InvitePlatformUser(
    { add, renew, isOpen: vi.fn(), accept: vi.fn() },
    { sendInvitation },
  );
  const sentHash = () => {
    const secret = sendInvitation.mock.lastCall?.[1];
    return secret && OneTimeSecretHash.of(secret).reveal();
  };
  return { invite, add, renew, sendInvitation, sentHash };
};

describe("InvitePlatformUser", () => {
  it.each([true, false])(
    "saves an invited user, then emails the link, and says whether it was sent: %s",
    async (isSent) => {
      const { invite, add, sendInvitation, sentHash } = setUp(isSent);

      const result = await invite.execute(INVITEE);

      const [user, hash] = add.mock.lastCall ?? [];
      expect(user).toMatchObject({ ...INVITEE, status: "invited" });
      expect(result).toEqual({ userId: user?.id, isSent });
      expect(sendInvitation.mock.lastCall?.[0]).toBe(INVITEE);
      expect(hash?.reveal()).toBe(sentHash());
    },
  );

  it("sends nothing when the email address is in use", async () => {
    const { invite, add, sendInvitation } = setUp();
    add.mockResolvedValue(false);

    expect(await invite.execute(INVITEE)).toBe("email_in_use");
    expect(sendInvitation).not.toHaveBeenCalled();
  });

  it("resends with a new link each time", async () => {
    const { invite, renew, sentHash } = setUp();

    expect(await invite.resend(USER.id)).toEqual({
      userId: USER.id,
      isSent: true,
    });
    const first = sentHash();
    await invite.resend(USER.id);

    expect(sentHash()).not.toBe(first);
    expect(renew.mock.lastCall?.[1].reveal()).toBe(sentHash());
  });

  it.each(["unknown", "changed"] as const)(
    "resends nothing to a user who is %s",
    async (refusal) => {
      const { invite, renew, sendInvitation } = setUp();
      renew.mockResolvedValue(refusal);

      expect(await invite.resend(USER.id)).toBe(refusal);
      expect(sendInvitation).not.toHaveBeenCalled();
    },
  );
});
