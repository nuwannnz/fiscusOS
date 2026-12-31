import { AsyncLocalStorage } from "node:async_hooks";
import { EventEmitter } from "node:events";
import { setImmediate } from "node:timers/promises";
import { describe, expect, it } from "vitest";
import { addLogContext, runWithLogContext } from "./index.js";
import { readEntries } from "./test/helpers/read-entries.js";

describe("log context", () => {
  it("adds the request ID to every entry, including after await", async () => {
    const entries = await readEntries((logger) =>
      runWithLogContext("request-1", async () => {
        logger.info("before");
        await setImmediate();
        logger.error("after", { attempts: 2 });
      }),
    );

    expect(entries).toMatchObject([
      { message: "before", requestId: "request-1" },
      { message: "after", requestId: "request-1", attempts: 2 },
    ]);
  });

  it("keeps two overlapping pieces of work apart", async () => {
    const entries = await readEntries((logger) => {
      const work = (requestId: string, userId: string) =>
        runWithLogContext(requestId, async () => {
          await setImmediate();
          addLogContext({ userId });
          await setImmediate();
          logger.info(requestId);
        });
      return Promise.all([
        work("request-1", "user-1"),
        work("request-2", "user-2"),
      ]);
    });

    expect(entries).toHaveLength(2);
    expect(entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "request-1",
          requestId: "request-1",
          userId: "user-1",
        }),
        expect.objectContaining({
          message: "request-2",
          requestId: "request-2",
          userId: "user-2",
        }),
      ]),
    );
  });

  it("adds a later ID to the entry of a listener registered earlier", async () => {
    const response = new EventEmitter();

    const entries = await readEntries((logger) => {
      runWithLogContext("request-1", () => {
        response.on(
          "finish",
          AsyncLocalStorage.bind(() => logger.info("finished")),
        );
        addLogContext({ userId: "user-1", organisationId: "organisation-1" });
      });
      response.emit("finish");
    });

    expect(entries).toMatchObject([
      {
        requestId: "request-1",
        userId: "user-1",
        organisationId: "organisation-1",
      },
    ]);
  });

  it("does not let a field replace the context", async () => {
    const entries = await readEntries((logger) =>
      runWithLogContext("request-1", () => {
        addLogContext({ userId: "user-1" });
        logger.info("Tried", { requestId: "fake", userId: "fake" });
      }),
    );

    expect(entries).toMatchObject([
      { requestId: "request-1", userId: "user-1" },
    ]);
  });

  it("keeps a field whose name the context does not hold", async () => {
    const entries = await readEntries((logger) =>
      runWithLogContext("request-1", () =>
        logger.info("Kept", { userId: "user-1" }),
      ),
    );

    expect(entries).toMatchObject([
      { requestId: "request-1", userId: "user-1" },
    ]);
  });

  it("ignores any other name, a new request ID and an undefined value", async () => {
    const entries = await readEntries((logger) =>
      runWithLogContext("request-1", () => {
        addLogContext({ userId: "user-1" });
        const bypassed = {
          userId: undefined,
          requestId: "fake",
          email: "jane@example.com",
        };
        addLogContext(bypassed as object);
        logger.info("Unchanged");
      }),
    );

    expect(entries).toEqual([
      {
        time: expect.any(String),
        level: "info",
        message: "Unchanged",
        requestId: "request-1",
        userId: "user-1",
      },
    ]);
  });

  it("does nothing outside any work", async () => {
    const entries = await readEntries((logger) => {
      addLogContext({ userId: "user-1" });
      logger.info("Outside");
      runWithLogContext("request-1", () => logger.info("Inside"));
    });

    expect(entries[0]).not.toHaveProperty("userId");
    expect(entries[1]).toMatchObject({ requestId: "request-1" });
    expect(entries[1]).not.toHaveProperty("userId");
  });
});
