import { applicationUrl, platformUrl } from "@fiscus-os/db";
import { z } from "zod";
import {
  EMAIL_FROM_EXPECTATION,
  SMTP_TLS_EXPECTATION,
  SMTP_URL_EXPECTATION,
  WEB_URL_EXPECTATION,
} from "./constants/email.js";
import { MAX_PORT, PORT_EXPECTATION } from "./constants/port.js";
import { TRUSTED_PROXIES_EXPECTATION } from "./constants/trusted-proxies.js";
import { parseUrl } from "./helpers/parse-url.js";

export const configurationSchema = z.object({
  DATABASE_APPLICATION_URL: applicationUrl,
  DATABASE_PLATFORM_URL: platformUrl,
  PORT: z
    .string({ error: PORT_EXPECTATION })
    .regex(/^[1-9]\d{0,4}$/, { error: PORT_EXPECTATION })
    .transform(Number)
    .pipe(z.number().max(MAX_PORT, { error: PORT_EXPECTATION })),
  TRUSTED_PROXIES: z
    .string()
    .default("")
    .transform((text) =>
      text
        .split(",")
        .map((address) => address.trim())
        .filter(Boolean),
    )
    .pipe(
      z.array(
        z.union([z.ipv4(), z.ipv6(), z.cidrv4(), z.cidrv6()], {
          error: TRUSTED_PROXIES_EXPECTATION,
        }),
      ),
    ),
  SMTP_URL: z
    .string({ error: SMTP_URL_EXPECTATION })
    .transform((text) => parseUrl(text, ["smtp:", "smtps:"]))
    .pipe(z.instanceof(URL, { error: SMTP_URL_EXPECTATION })),
  // Invitations hold secrets, so sending them unencrypted has to be chosen.
  SMTP_TLS: z
    .enum(["required", "off"], { error: SMTP_TLS_EXPECTATION })
    .default("required"),
  EMAIL_FROM: z.email({ error: EMAIL_FROM_EXPECTATION }),
  WEB_URL: z
    .string({ error: WEB_URL_EXPECTATION })
    .transform((text) => {
      const url = parseUrl(text, ["http:", "https:"]);
      return url?.href === `${url?.origin}/` ? url : undefined;
    })
    .pipe(z.instanceof(URL, { error: WEB_URL_EXPECTATION })),
});
