import "reflect-metadata";
import { connectAsApplication } from "@fiscus-os/db";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { configurationSchema } from "./configuration/configuration-schema.js";
import { readConfiguration } from "./configuration/helpers/read-configuration.js";

try {
  const { PORT, DATABASE_APPLICATION_URL } = readConfiguration(
    configurationSchema,
    process.env,
  );
  const pool = await connectAsApplication(DATABASE_APPLICATION_URL);
  const app = await NestFactory.create(AppModule);
  // Ending a pool twice throws, and both signals can arrive.
  let stopping: Promise<void> | undefined;
  const stop = async () => {
    await app.close();
    await pool.end();
  };
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => (stopping ??= stop()));
  }
  await app.listen(PORT);
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  console.error(`The API could not start: ${reason}`);
  process.exit(1);
}
