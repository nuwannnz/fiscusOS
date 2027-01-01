import { queryDatabase } from "@fiscus-os/db/testing";

/** Makes each wait for another attempt outlast the test on a slow machine. */
export const lengthenWaits = (adminUrl: string) =>
  queryDatabase(
    adminUrl,
    `UPDATE platform_sign_in_attempts
      SET next_attempt_at = next_attempt_at + interval '1 hour'
      WHERE next_attempt_at > now()`,
  );
