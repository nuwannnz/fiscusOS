import { describe, expect, it } from "vitest";
import { ISO_TIME } from "./test/constants/iso-time.js";
import { readEntry } from "./test/helpers/read-entry.js";

describe("logger", () => {
  it.each(["info", "warn", "error"] as const)(
    "writes only the time, level, message and fields for %s",
    (level) => {
      const entry = readEntry((logger) =>
        logger[level]("Invoice posted", { requestId: "request-1", lines: 2 }),
      );

      expect(entry).toEqual({
        time: expect.stringMatching(ISO_TIME),
        level,
        message: "Invoice posted",
        requestId: "request-1",
        lines: 2,
      });
    },
  );

  it("keeps a message with line breaks and percent signs on one line", () => {
    const message = "First\nsecond\r\n%s %d %j %%";

    const entry = readEntry((logger) => logger.info(message));

    expect(entry).toMatchObject({ message });
  });
});
