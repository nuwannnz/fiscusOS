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
import {
  CREATE_COMMAND,
  CREATE_USAGE,
} from "./admin-commands/constants/usage.js";
import { readOptions } from "./admin-commands/helpers/read-options.js";
import { runAdminCommand } from "./admin-commands/helpers/run-admin-command.js";

await runAdminCommand(
  CREATE_COMMAND,
  (args) => {
    const options = readOptions(args, ["name", "email"], CREATE_USAGE);
    return {
      name: PlatformUserName.from(options.name),
      email: EmailAddress.from(options.email),
    };
  },
  async (admin, password, pool) => {
    const isCreated = await new CreateFirstAdmin(
      new PostgresPlatformUsers(pool),
      new Argon2PasswordHasher(),
    ).execute({ ...admin, password: NewPassword.from(password) });
    if (!isCreated) {
      throw new Error("A platform admin already exists. Nothing was changed.");
    }
    console.log("The first platform admin was created.");
  },
);
