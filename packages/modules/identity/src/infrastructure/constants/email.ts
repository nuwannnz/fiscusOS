export const SENDER_NAME = "fiscusOS";

export const DEFAULT_SMTP_PORTS = { "smtp:": 587, "smtps:": 465 } as const;

/** For each step, so that a person is not left waiting for a mail server. */
export const MAIL_SERVER_TIMEOUT_MS = 10_000;

// Pages of the web app.
export const INVITATION_PATH = "/platform/invitation";

export const PASSWORD_RESET_PATH = "/platform/password-reset";
