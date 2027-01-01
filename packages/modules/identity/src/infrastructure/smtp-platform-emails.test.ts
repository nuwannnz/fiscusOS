import { expect, it, vi } from "vitest";
import { EmailAddress } from "../domain/value-objects/email-address.js";
import { OneTimeSecret } from "../domain/value-objects/one-time-secret.js";
import { PlatformUserName } from "../domain/value-objects/platform-user-name.js";
import type { SmtpMailer } from "./smtp-mailer.js";
import { SmtpPlatformEmails } from "./smtp-platform-emails.js";

it("sends an invitation with a link whose secret no server sees", async () => {
  const send = vi.fn<SmtpMailer["send"]>(async () => true);
  const emails = new SmtpPlatformEmails(
    { send },
    new URL("https://books.example.com"),
  );
  const to = {
    name: PlatformUserName.from("Grace"),
    email: EmailAddress.from("grace@example.com"),
  };
  const secret = OneTimeSecret.generate();

  expect(await emails.sendInvitation(to, secret)).toBe(true);

  const [email] = send.mock.lastCall ?? [];
  expect(email?.to).toBe(to);
  expect(email?.text).toContain("Hello Grace,");
  expect(email?.text).toContain("72 hours");
  expect(email?.text.split("\n")).toContain(
    `https://books.example.com/platform/invitation#${secret.reveal()}`,
  );
});
