import { applicationUrl, platformUrl } from "@fiscus-os/db";
import { z } from "zod";
import { MAX_PORT, PORT_EXPECTATION } from "./constants/port.js";
import { TRUSTED_PROXIES_EXPECTATION } from "./constants/trusted-proxies.js";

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
});
