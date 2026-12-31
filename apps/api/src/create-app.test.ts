import "reflect-metadata";
import { Inject, Module } from "@nestjs/common";
import { expect, it } from "vitest";
import { createApp } from "./create-app.js";

class NeedsUnknownProvider {
  constructor(@Inject("UNKNOWN_PROVIDER") readonly unknown: unknown) {}
}

@Module({ providers: [NeedsUnknownProvider] })
class BrokenModule {}

it("fails with the reason when NestJS cannot build the module", async () => {
  await expect(createApp(BrokenModule)).rejects.toThrow("UNKNOWN_PROVIDER");
});
