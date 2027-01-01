import { defineRoute, numberFromText } from "@fiscus-os/contracts";
import { Access, Route } from "@fiscus-os/contracts/nest";
import { Controller, Get, Module, Post } from "@nestjs/common";
import { type Mock, vi } from "vitest";
import { z } from "zod";
import { createTestAppModule } from "../helpers/create-test-app-module.js";

// Every method calls this, so a test can see whether one ran.
export const run: Mock<() => void> = vi.fn();

const readPublic = defineRoute({
  method: "GET",
  path: "/v1/public",
  access: "public",
});

const updateProtected = defineRoute({
  method: "PUT",
  path: "/v1/protected/:id",
  access: { permission: "samples.update" },
  parameters: z.object({ id: numberFromText }),
  query: z.strictObject({ page: numberFromText }),
  body: z.strictObject({ name: z.string() }),
});

@Controller()
class AccessSamplesController {
  @Get("public")
  @Access("public")
  open() {
    run();
  }

  @Get("protected")
  @Access({ permission: "samples.read" })
  protect() {
    run();
  }

  @Get("undeclared")
  undeclared() {
    run();
  }

  @Post("undeclared")
  createUndeclared() {
    run();
  }

  @Route(readPublic)
  readPublic(): undefined {
    run();
  }

  @Route(updateProtected)
  updateProtected(): undefined {
    run();
  }
}

@Module({
  imports: [createTestAppModule()],
  controllers: [AccessSamplesController],
})
export class AccessSamplesModule {}
