import { logger } from "@fiscus-os/logger";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EmailAddress } from "../domain/value-objects/email-address.js";
import { PlatformUserName } from "../domain/value-objects/platform-user-name.js";
import { SmtpMailer } from "./smtp-mailer.js";
import { startMailServer } from "./test/helpers/start-mail-server.js";

const send = (
  server: URL,
  { isEncryptionRequired = false, email = "grace@example.com" } = {},
) =>
  new SmtpMailer({
    server,
    sender: "no-reply@example.com",
    isEncryptionRequired,
  }).send({
    to: {
      name: PlatformUserName.from("Grace"),
      email: EmailAddress.from(email),
    },
    subject: "A subject",
    text: "Some text",
  });

describe("SmtpMailer", () => {
  const logError = vi.spyOn(logger, "error");

  beforeEach(() => {
    logError.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("sends an email over SMTP", async () => {
    const { url, received } = await startMailServer();

    expect(await send(url)).toBe(true);

    expect(received).toEqual(
      expect.arrayContaining([
        "MAIL FROM:<no-reply@example.com>",
        "RCPT TO:<grace@example.com>",
        "From: fiscusOS <no-reply@example.com>",
        "To: Grace <grace@example.com>",
        "Subject: A subject",
        "Auto-Submitted: auto-generated",
        "Some text",
      ]),
    );
    expect(logError).not.toHaveBeenCalled();
  });

  it("sends nothing to an address that could be read as two", async () => {
    const { url, received } = await startMailServer();

    expect(await send(url, { email: "grace,ada@example.com" })).toBe(false);
    expect(received.join()).not.toContain("RCPT");
  });

  it("sends nothing unencrypted unless that was chosen", async () => {
    const { url, received } = await startMailServer();

    expect(await send(url, { isEncryptionRequired: true })).toBe(false);
    expect(received.join()).not.toContain("MAIL FROM");
  });

  it("logs why the server refused the receiver", async () => {
    const { url } = await startMailServer({
      receiverReply: "550 no such user grace@example.com",
    });

    expect(await send(url)).toBe(false);

    const [message, fields] = logError.mock.lastCall ?? [];
    expect(message).toBe("Email was not sent");
    expect(fields).toMatchObject({ failure: "EENVELOPE", smtpStatus: 550 });
  });

  it("says that an email was not sent when the server cannot be reached", async () => {
    expect(await send(new URL("smtp://127.0.0.1:1"))).toBe(false);
    expect(logError).toHaveBeenCalledOnce();
  });
});
