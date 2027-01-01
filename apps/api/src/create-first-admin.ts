import { connectAsPlatform, platformUrl, runCommand } from "@fiscus-os/db";
import {
  CreateFirstAdmin,
  EmailAddress,
  NewPassword,
  PlatformUserName,
} from "@fiscus-os/identity";
import {
  Argon2PasswordHasher,
  PostgresPlatformUsers,
} from "@fiscus-os/identity/infrastructure";
import { z } from "zod";
import { readConfiguration } from "./configuration/helpers/read-configuration.js";
import { COMMAND } from "./first-admin/constants/usage.js";
import { readAdminOptions } from "./first-admin/helpers/read-admin-options.js";
import { readPassword } from "./first-admin/helpers/read-password.js";

await runCommand(COMMAND, async () => {
  const options = readAdminOptions(process.argv.slice(2));
  const name = PlatformUserName.from(options.name);
  const email = EmailAddress.from(options.email);
  const { DATABASE_PLATFORM_URL } = readConfiguration(
    z.object({ DATABASE_PLATFORM_URL: platformUrl }),
    process.env,
  );
  const pool = await connectAsPlatform(DATABASE_PLATFORM_URL);
  try {
    const password = NewPassword.from(
      await readPassword(process.stdin, process.stderr),
    );
    const isCreated = await new CreateFirstAdmin(
      new PostgresPlatformUsers(pool),
      new Argon2PasswordHasher(),
    ).execute({ name, email, password });
    if (!isCreated) {
      throw new Error("A platform admin already exists. Nothing was changed.");
    }
    console.log("The first platform admin was created.");
  } finally {
    await pool.end();
  }
});
