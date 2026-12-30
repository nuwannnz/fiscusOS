import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { REMOVAL_DEADLINE_MS, REMOVAL_POLL_MS } from "../constants/docker.js";
import { findContainers } from "./find-containers.js";

// This file must not start a database: its cleanup link would keep Ryuk waiting.
describe("interrupted run", () => {
  let child: ChildProcess;
  let connectionUri: string;

  beforeAll(async () => {
    const fixture = fileURLToPath(
      new URL("../../../dist/test/fixtures/hold-database.js", import.meta.url),
    );
    const holder = spawn(process.execPath, [fixture]);
    child = holder;
    let errors = "";
    holder.stderr.on("data", (chunk) => (errors += chunk));
    let output = "";
    connectionUri = await new Promise<string>((resolve, reject) => {
      holder.stdout.on("data", (chunk) => {
        output += chunk;
        const end = output.indexOf("\n");
        if (end >= 0) resolve(output.slice(0, end));
      });
      holder.on("error", reject);
      holder.on("close", () => reject(new Error(errors)));
    });
  });

  afterAll(() => {
    child.kill("SIGKILL");
  });

  it(
    "removes the container when the run is interrupted",
    { timeout: REMOVAL_DEADLINE_MS + 10_000 },
    async () => {
      expect(await findContainers(connectionUri)).toHaveLength(1);

      const exited = once(child, "exit");
      child.kill("SIGKILL");
      await exited;

      await vi.waitFor(
        async () => {
          expect(await findContainers(connectionUri)).toEqual([]);
        },
        { timeout: REMOVAL_DEADLINE_MS, interval: REMOVAL_POLL_MS },
      );
    },
  );
});
