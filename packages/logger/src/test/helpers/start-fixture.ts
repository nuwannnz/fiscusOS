import { spawn } from "node:child_process";
import { once } from "node:events";
import type { Readable, Writable } from "node:stream";
import { fileURLToPath } from "node:url";

export interface RunningFixture {
  input: Writable;
  output: Readable | null;
  errors: Readable;
  exited: Promise<unknown[]>;
}

export function startFixture(output: "pipe" | number): RunningFixture {
  const path = fileURLToPath(
    new URL("../../../dist/test/fixtures/log-entries.js", import.meta.url),
  );
  const fixture = spawn(process.execPath, [path], {
    stdio: ["pipe", output, "pipe"],
  });
  return {
    input: fixture.stdin!,
    output: fixture.stdout,
    errors: fixture.stderr!,
    exited: once(fixture, "exit"),
  };
}
