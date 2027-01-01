import type { PlatformEmails } from "../application/platform-emails.js";
import { LINK_LIFETIME_HOURS } from "../domain/constants/link-limits.js";
import type { PlatformUser } from "../domain/platform-user.js";
import type { OneTimeSecret } from "../domain/value-objects/one-time-secret.js";
import { INVITATION_PATH } from "./constants/email.js";
import type { SmtpMailer } from "./smtp-mailer.js";

export class SmtpPlatformEmails implements PlatformEmails {
  constructor(
    private readonly mailer: Pick<SmtpMailer, "send">,
    /** Configured, because a request could name any address as its own. */
    private readonly webAddress: URL,
  ) {}

  sendInvitation(
    to: Pick<PlatformUser, "name" | "email">,
    secret: OneTimeSecret,
  ): Promise<boolean> {
    return this.mailer.send({
      to,
      subject: "Your invitation to fiscusOS",
      text: [
        `Hello ${to.name},`,
        `You are invited to help operate a fiscusOS deployment. Choose a password to start:`,
        this.createLink(INVITATION_PATH, secret),
        `The link works once, for ${LINK_LIFETIME_HOURS.invitation} hours. If you did not expect this email, you can ignore it.`,
      ].join("\n\n"),
    });
  }

  // Browsers never send the part after #, so the secret stays out of logs.
  private createLink(path: string, secret: OneTimeSecret): string {
    const link = new URL(path, this.webAddress);
    link.hash = secret.reveal();
    return link.href;
  }
}
