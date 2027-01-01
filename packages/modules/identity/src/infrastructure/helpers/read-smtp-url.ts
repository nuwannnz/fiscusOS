import { DEFAULT_SMTP_PORTS } from "../constants/email.js";

/** `smtps:` is encrypted from the start, and `smtp:` once connected. */
export const readSmtpUrl = (url: URL) => {
  const isSecure = url.protocol === "smtps:";
  return {
    host: url.hostname.replace(/^\[|\]$/g, ""),
    port: Number(url.port || DEFAULT_SMTP_PORTS[isSecure ? "smtps:" : "smtp:"]),
    secure: isSecure,
    ...(url.username && {
      auth: {
        user: decodeURIComponent(url.username),
        pass: decodeURIComponent(url.password),
      },
    }),
  };
};
