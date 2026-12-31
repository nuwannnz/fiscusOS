import type { Type } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

export const createApp = async (module: Type) => {
  const app = await NestFactory.create(module, { rawBody: true });
  await app.init();
  return app;
};
