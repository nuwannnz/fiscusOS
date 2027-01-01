import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ADMIN } from "../constants/platform-admin.js";

/** Runs the built installation command, with the password as its input. */
export const createAdmin = (
  platformUrl: string,
  {
    args = ["--name", ADMIN.name, "--email", ADMIN.email],
    password = ADMIN.password,
  } = {},
) => {
  const command = new URL(
    "../../../dist/create-first-admin.js",
    import.meta.url,
  );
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
