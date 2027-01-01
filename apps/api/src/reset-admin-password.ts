import {
  EmailAddress,
  NewPassword,
  ResetAdminPassword,
} from "@fiscus-os/identity";
import {
  Argon2PasswordHasher,
  PostgresPlatformPasswords,
} from "@fiscus-os/identity/infrastructure";
import {
  RESET_COMMAND,
  RESET_USAGE,
} from "./admin-commands/constants/usage.js";
import { readOptions } from "./admin-commands/helpers/read-options.js";
import { runAdminCommand } from "./admin-commands/helpers/run-admin-command.js";

await runAdminCommand(
  RESET_COMMAND,
  (args) => EmailAddress.from(readOptions(args, ["email"], RESET_USAGE).email),
  async (email, password, pool) => {
    const isReset = await new ResetAdminPassword(
      new PostgresPlatformPasswords(pool),
      new Argon2PasswordHasher(),
    ).execute(email, NewPassword.from(password));
    if (!isReset) {
      throw new Error(
        "No active platform admin has this email address. Nothing was changed.",
      );
    }
    console.log("The password was changed, and the admin was signed out.");
  },
);
