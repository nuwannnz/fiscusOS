import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { REMOVAL_DEADLINE_MS, REMOVAL_POLL_MS } from "../constants/docker.js";
import { findContainers } from "./find-containers.js";
import { holdDatabaseInProcess } from "./hold-database-in-process.js";

describe("interrupted run", () => {
  const holders: ChildProcess[] = [];
  let interrupted: ChildProcess;
  let interruptedUri: string;
  let otherUri: string;

  const hold = async () => {
    const held = await holdDatabaseInProcess();
    holders.push(held.holder);
    return held;
  };

  beforeAll(async () => {
    ({ connectionUri: otherUri } = await hold());
    ({ holder: interrupted, connectionUri: interruptedUri } = await hold());
  });

  afterAll(() => {
    for (const holder of holders) holder.kill("SIGKILL");
  });

  it(
    "removes the container while another run is still using its own",
    { timeout: REMOVAL_DEADLINE_MS + 10_000 },
    async () => {
      expect(await findContainers(interruptedUri)).toHaveLength(1);

      const exited = once(interrupted, "exit");
      interrupted.kill("SIGKILL");
      await exited;

      await vi.waitFor(
        async () => {
          expect(await findContainers(interruptedUri)).toEqual([]);
        },
        { timeout: REMOVAL_DEADLINE_MS, interval: REMOVAL_POLL_MS },
      );
      expect(await findContainers(otherUri)).toHaveLength(1);
    },
  );
});
