import type { PlatformUser } from "../domain/platform-user.js";
import { EmailAddress } from "../domain/value-objects/email-address.js";
import {
  OneTimeSecret,
  OneTimeSecretHash,
} from "../domain/value-objects/one-time-secret.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { PlatformUserName } from "../domain/value-objects/platform-user-name.js";
import type { PlatformEmails } from "./platform-emails.js";
import type { PlatformInvitations } from "./platform-invitations.js";

export { EmailAddress, PlatformUserName };

export interface SentInvitation {
  readonly userId: PlatformUserId;
  /** If not, the user is saved and the invitation can be resent. */
  readonly isSent: boolean;
}

export class InvitePlatformUser {
  constructor(
    private readonly invitations: PlatformInvitations,
    private readonly emails: Pick<PlatformEmails, "sendInvitation">,
  ) {}

  async execute(
    invitee: Pick<PlatformUser, "name" | "email" | "role">,
  ): Promise<SentInvitation | "email_in_use"> {
    const userId = PlatformUserId.generate();
    const secret = OneTimeSecret.generate();
    const isAdded = await this.invitations.add(
      { ...invitee, id: userId, status: "invited" },
      OneTimeSecretHash.of(secret),
    );
    if (!isAdded) return "email_in_use";
    // Sent after the change is saved, so that the link always works.
    const isSent = await this.emails.sendInvitation(invitee, secret);
    return { userId, isSent };
  }

  async resend(
    userId: PlatformUserId,
  ): Promise<SentInvitation | "unknown" | "changed"> {
    const secret = OneTimeSecret.generate();
    const user = await this.invitations.renew(
      userId,
      OneTimeSecretHash.of(secret),
    );
    if (typeof user === "string") return user;
    return { userId, isSent: await this.emails.sendInvitation(user, secret) };
  }
}
