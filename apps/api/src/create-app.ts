import type { Type } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { assignRequestId } from "./helpers/assign-request-id.js";

export const createApp = async (module: Type) => {
  const app = await NestFactory.create<NestExpressApplication>(module, {
    rawBody: true,
  });
  app.disable("x-powered-by");
  // init() adds the body parsers, and their failures need an ID too.
  app.use(assignRequestId);
  await app.init();
  return app;
};
