import "reflect-metadata";
import { connectAsApplication, connectAsPlatform } from "@fiscus-os/db";
import { SignInPlatformUser } from "@fiscus-os/identity";
import {
  Argon2PasswordHasher,
  PostgresPlatformSessions,
  PostgresPlatformUsers,
} from "@fiscus-os/identity/infrastructure";
import { logger } from "@fiscus-os/logger";
import { PostgresDatabaseCheck } from "@fiscus-os/system/infrastructure";
import { createAppModule } from "./app.module.js";
import { configurationSchema } from "./configuration/configuration-schema.js";
import { readConfiguration } from "./configuration/helpers/read-configuration.js";
import { createApp } from "./create-app.js";

try {
  const { PORT, DATABASE_APPLICATION_URL, DATABASE_PLATFORM_URL } =
    readConfiguration(configurationSchema, process.env);
  const pool = await connectAsApplication(DATABASE_APPLICATION_URL);
  const platformPool = await connectAsPlatform(DATABASE_PLATFORM_URL);
  const app = await createApp(
    createAppModule({
      databaseCheck: new PostgresDatabaseCheck(pool),
      signInPlatformUser: new SignInPlatformUser(
        new PostgresPlatformUsers(platformPool),
        new PostgresPlatformSessions(platformPool),
        new Argon2PasswordHasher(),
      ),
    }),
  );
  // Ending a pool twice throws, and both signals can arrive.
  let stopping: Promise<void> | undefined;
  const stop = async () => {
    await app.close();
    await Promise.all([pool.end(), platformPool.end()]);
    logger.info("API stopped");
  };
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => (stopping ??= stop()));
  }
  await app.listen(PORT);
  logger.info("API started");
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  console.error(`The API could not start: ${reason}`);
  process.exit(1);
}
