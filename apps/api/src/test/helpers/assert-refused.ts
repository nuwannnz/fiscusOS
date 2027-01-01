import { expect } from "vitest";
import { UNUSED_PLATFORM_URL } from "../constants/database.js";
import { MAIL_SETTINGS } from "../constants/mail.js";
import { findFreePort } from "./find-free-port.js";
import { startApi } from "./start-api.js";

export const assertRefused = async (
  applicationUrl: string,
  reason: string,
  platformUrl = UNUSED_PLATFORM_URL,
) => {
  const { output, closed } = startApi({
    PORT: String(await findFreePort()),
    DATABASE_APPLICATION_URL: applicationUrl,
    DATABASE_PLATFORM_URL: platformUrl,
    ...MAIL_SETTINGS,
  });

  expect(await closed).toEqual({ code: 1, signal: null });
  expect(output.stderr).toContain(reason);
  const printed = `${output.stdout}${output.stderr}`;
  expect(printed).not.toMatch(/postgres(ql)?:\/\//);
  for (const url of [applicationUrl, platformUrl]) {
    const { password, searchParams } = new URL(url);
    expect(printed).not.toContain(decodeURIComponent(password));
    const override = searchParams.get("password");
    if (override) expect(printed).not.toContain(override);
  }
};
