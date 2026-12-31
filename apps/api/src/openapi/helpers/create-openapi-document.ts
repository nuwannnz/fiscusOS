import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

// Never call SwaggerModule.setup: its web page would bypass the access rules.
export const createOpenApiDocument = (app: INestApplication) => ({
  ...SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle("fiscusOS API").setVersion("1").build(),
    { onlyIncludeDecoratedEndpoints: true },
  ),
});
