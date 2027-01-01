import {
  connectAsPlatform,
  type DatabasePool,
  platformUrl,
  runCommand,
} from "@fiscus-os/db";
import { z } from "zod";
import { readConfiguration } from "../../configuration/helpers/read-configuration.js";
import { readPassword } from "./read-password.js";

/** Runs an installation command that sets a password, which it asks for. */
export const runAdminCommand = <Options>(
  command: string,
  readInput: (args: string[]) => Options,
  work: (
    options: Options,
    password: string,
    pool: DatabasePool,
  ) => Promise<void>,
) =>
  runCommand(command, async () => {
    const options = readInput(process.argv.slice(2));
    const { DATABASE_PLATFORM_URL } = readConfiguration(
      z.object({ DATABASE_PLATFORM_URL: platformUrl }),
      process.env,
    );
    const pool = await connectAsPlatform(DATABASE_PLATFORM_URL);
    try {
      await work(
        options,
        await readPassword(process.stdin, process.stderr),
        pool,
      );
    } finally {
      await pool.end();
    }
  });
