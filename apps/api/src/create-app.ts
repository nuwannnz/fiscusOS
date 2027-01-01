import type { DynamicModule, Type } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AccessGuard } from "./access/access.guard.js";
import { ErrorFilter } from "./errors/error-filter.js";
import { assignRequestId } from "./helpers/assign-request-id.js";
import { logRequest } from "./helpers/log-request.js";
import { createOpenApiDocument } from "./openapi/helpers/create-openapi-document.js";
import { OpenApiController } from "./openapi/openapi.controller.js";
import { OpenApiModule } from "./openapi/openapi.module.js";

export const createApp = async (module: Type | DynamicModule) => {
  const app = await NestFactory.create<NestExpressApplication>(
    { module: OpenApiModule, imports: [module] },
    // Messages are off, so a failure must be thrown to say why.
    { rawBody: true, logger: false, abortOnError: false },
  );
  app.disable("x-powered-by");
  // init() adds the body parsers, and their failures need an ID and an entry too.
  app.use(assignRequestId);
  app.use(logRequest);
  app.useGlobalFilters(new ErrorFilter(app.getHttpAdapter()));
  // NestJS fixes the guards of each route inside init().
  app.useGlobalGuards(new AccessGuard(app));
  // Built before the start, so a schema that JSON cannot carry stops it.
  app.get(OpenApiController).document = createOpenApiDocument(app);
  await app.init();
  return app;
};
