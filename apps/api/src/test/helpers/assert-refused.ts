import { expect } from "vitest";
import { findFreePort } from "./find-free-port.js";
import { startApi } from "./start-api.js";

export const assertRefused = async (applicationUrl: string, reason: string) => {
  const { output, closed } = startApi({
    PORT: String(await findFreePort()),
    DATABASE_APPLICATION_URL: applicationUrl,
  });

  expect(await closed).toEqual({ code: 1, signal: null });
  expect(output.stderr).toContain(reason);
  const printed = `${output.stdout}${output.stderr}`;
  expect(printed).not.toMatch(/postgres(ql)?:\/\//);
  const { password, searchParams } = new URL(applicationUrl);
  expect(printed).not.toContain(decodeURIComponent(password));
  const override = searchParams.get("password");
  if (override) expect(printed).not.toContain(override);
};
