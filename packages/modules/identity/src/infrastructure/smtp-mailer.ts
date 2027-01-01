import { logger } from "@fiscus-os/logger";
import { createTransport, type Transporter } from "nodemailer";
import type { EmailAddress } from "../domain/value-objects/email-address.js";
import type { PlatformUserName } from "../domain/value-objects/platform-user-name.js";
import { MAIL_SERVER_TIMEOUT_MS, SENDER_NAME } from "./constants/email.js";
import { describeMailFailure } from "./helpers/describe-mail-failure.js";
import { readSmtpUrl } from "./helpers/read-smtp-url.js";

export interface MailSettings {
  readonly server: URL;
  readonly sender: string;
  /** Only a mail catcher on this machine may do without encryption. */
  readonly isEncryptionRequired: boolean;
}

export interface Email {
  readonly to: {
    readonly name: PlatformUserName;
    readonly email: EmailAddress;
  };
  readonly subject: string;
  readonly text: string;
}

export class SmtpMailer {
  private readonly transport: Transporter;
  private readonly sender: string;

  constructor({ server, sender, isEncryptionRequired }: MailSettings) {
    this.sender = sender;
    this.transport = createTransport({
      ...readSmtpUrl(server),
      requireTLS: isEncryptionRequired,
      connectionTimeout: MAIL_SERVER_TIMEOUT_MS,
      greetingTimeout: MAIL_SERVER_TIMEOUT_MS,
      socketTimeout: MAIL_SERVER_TIMEOUT_MS,
      dnsTimeout: MAIL_SERVER_TIMEOUT_MS,
    });
  }

  /** Returns whether the mail server accepted it. A failure is logged. */
  async send({ to, subject, text }: Email): Promise<boolean> {
    try {
      await this.transport.sendMail({
        from: { name: SENDER_NAME, address: this.sender },
        // An object, because text could be read as several addresses.
        to: { name: to.name.toString(), address: to.email.toString() },
        subject,
        text,
        // Stops automatic replies, such as "out of office".
        headers: { "Auto-Submitted": "auto-generated" },
      });
      return true;
    } catch (error) {
      logger.error("Email was not sent", {
        error,
        ...describeMailFailure(error),
      });
      return false;
    }
  }
}
