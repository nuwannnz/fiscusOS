import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ADMIN } from "../constants/platform-admin.js";
import { NEW_PASSWORD } from "../constants/platform-invitee.js";

/** Runs a built installation command, with the password as its input. */
const runAdminCommand = (
  entry: string,
  platformUrl: string,
  args: string[],
  password: string,
) => {
  const command = new URL(`../../../dist/${entry}`, import.meta.url);
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [fileURLToPath(command), ...args],
    {
      env: { DATABASE_PLATFORM_URL: platformUrl },
      input: `${password}\n`,
      encoding: "utf8",
    },
  );
  return { status, output: `${stdout}${stderr}` };
};

export const createAdmin = (
  platformUrl: string,
  {
    args = ["--name", ADMIN.name, "--email", ADMIN.email],
    password = ADMIN.password,
  } = {},
) => runAdminCommand("create-first-admin.js", platformUrl, args, password);

export const resetAdminPassword = (
  platformUrl: string,
  { args = ["--email", ADMIN.email], password = NEW_PASSWORD } = {},
) => runAdminCommand("reset-admin-password.js", platformUrl, args, password);
