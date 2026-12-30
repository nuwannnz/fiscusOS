import { describe, expect, it } from "vitest";
import { PORT_EXPECTATION } from "./configuration/constants/port.js";
import { startApi } from "./test/helpers/start-api.js";

describe("API process", () => {
  it.each([
    { description: "missing", environment: {} },
    { description: "empty", environment: { PORT: "" } },
    { description: "not a number", environment: { PORT: "not-a-port" } },
    { description: "zero", environment: { PORT: "0" } },
    { description: "out of range", environment: { PORT: "70000" } },
  ])(
    "refuses a port that is $description without printing it",
    async ({ environment }) => {
      const { output, closed } = startApi(environment);

      expect(await closed).toEqual({ code: 1, signal: null });
      expect(output.stderr).toContain(`- PORT: ${PORT_EXPECTATION}`);
      expect(output.stdout).toBe("");
      if (environment.PORT) {
        expect(output.stderr).not.toContain(environment.PORT);
      }
    },
  );

  it.each([
    { description: "missing", value: undefined },
    { description: "empty", value: "" },
    { description: "not a URL", value: "secret, not a URL" },
    {
      description: "for the wrong role",
      value: "postgres://postgres:secret@localhost/fiscus_os",
    },
    {
      description: "for the wrong database",
      value: "postgres://fiscus_application:secret@localhost/other",
    },
  ])(
    "refuses a DATABASE_APPLICATION_URL that is $description without printing it",
    async ({ value }) => {
      const { output, closed } = startApi({
        PORT: "3000",
        DATABASE_APPLICATION_URL: value,
      });

      expect(await closed).toEqual({ code: 1, signal: null });
      expect(output.stderr).toContain("- DATABASE_APPLICATION_URL: ");
      expect(output.stdout).toBe("");
      expect(output.stderr).not.toContain("secret");
      if (value) expect(output.stderr).not.toContain(value);
    },
  );
});
