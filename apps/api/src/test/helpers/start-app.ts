import "reflect-metadata";
import type { AddressInfo } from "node:net";
import type { DynamicModule, Type } from "@nestjs/common";
import { createApp } from "../../create-app.js";

export const startApp = async (module: Type | DynamicModule) => {
  const app = await createApp(module);
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  return { app, url: `http://127.0.0.1:${port}` };
};
