import { expect, it } from "vitest";
import { ReadSystemStatus } from "./read-system-status.js";

it.each(["available", "unavailable"] as const)(
  "says that the database is %s",
  async (database) => {
    const status = new ReadSystemStatus({ check: async () => database });

    expect(await status.execute()).toStrictEqual({ database });
  },
);
