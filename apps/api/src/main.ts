import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { configurationSchema } from "./configuration/configuration-schema.js";
import { readConfiguration } from "./configuration/helpers/read-configuration.js";

try {
  const { PORT } = readConfiguration(configurationSchema, process.env);
  const app = await NestFactory.create(AppModule);
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => app.close());
  }
  await app.listen(PORT);
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  console.error(`The API could not start: ${reason}`);
  process.exit(1);
}
