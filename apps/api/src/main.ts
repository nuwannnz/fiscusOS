import "reflect-metadata";
import { connectAsApplication, connectAsPlatform } from "@fiscus-os/db";
import {
  Argon2PasswordHasher,
  PostgresManagedPlatformUsers,
  PostgresPlatformInvitations,
  PostgresPlatformPasswords,
  PostgresPlatformSessions,
  PostgresPlatformUsers,
  PostgresSignInAttempts,
  SmtpMailer,
  SmtpPlatformEmails,
} from "@fiscus-os/identity/infrastructure";
import { logger } from "@fiscus-os/logger";
import { PostgresDatabaseCheck } from "@fiscus-os/system/infrastructure";
import { createAppModule } from "./app.module.js";
import { configurationSchema } from "./configuration/configuration-schema.js";
import { readConfiguration } from "./configuration/helpers/read-configuration.js";
import { createApp } from "./create-app.js";
import { createIdentity } from "./create-identity.js";

try {
  const {
    PORT,
    DATABASE_APPLICATION_URL,
    DATABASE_PLATFORM_URL,
    TRUSTED_PROXIES,
    SMTP_URL,
    SMTP_TLS,
    EMAIL_FROM,
    WEB_URL,
  } = readConfiguration(configurationSchema, process.env);
  const pool = await connectAsApplication(DATABASE_APPLICATION_URL);
  const platformPool = await connectAsPlatform(DATABASE_PLATFORM_URL);
  const mailer = new SmtpMailer({
    server: SMTP_URL,
    sender: EMAIL_FROM,
    isEncryptionRequired: SMTP_TLS === "required",
  });
  const app = await createApp(
    createAppModule({
      databaseCheck: new PostgresDatabaseCheck(pool),
      identity: createIdentity({
        users: new PostgresPlatformUsers(platformPool),
        managedUsers: new PostgresManagedPlatformUsers(platformPool),
        invitations: new PostgresPlatformInvitations(platformPool),
        sessions: new PostgresPlatformSessions(platformPool),
        attempts: new PostgresSignInAttempts(platformPool),
        passwords: new PostgresPlatformPasswords(platformPool),
        resetRequests: new PostgresSignInAttempts(
          platformPool,
          "password-reset",
        ),
        hasher: new Argon2PasswordHasher(),
        emails: new SmtpPlatformEmails(mailer, WEB_URL),
      }),
    }),
  );
  // Without these, everyone behind a proxy would share one network address.
  app.set("trust proxy", TRUSTED_PROXIES);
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
