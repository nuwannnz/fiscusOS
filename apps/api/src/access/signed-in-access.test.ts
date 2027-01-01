import { Access } from "@fiscus-os/contracts/nest";
import { Controller, Get, Module } from "@nestjs/common";
import { beforeAll, describe, expect, it } from "vitest";
import { SESSION_COOKIE, SIGNED_IN } from "../test/constants/session.js";
import { assertError } from "../test/helpers/assert-error.js";
import { createTestAppModule } from "../test/helpers/create-test-app-module.js";
import { startApp } from "../test/helpers/start-app.js";

@Controller()
class SamplesController {
  @Get("held")
  @Access({ permission: "own-platform-account.manage" })
  held() {}

  @Get("not-held")
  @Access({ permission: "samples.read" })
  notHeld() {}
}

@Module({
  imports: [createTestAppModule(undefined, SIGNED_IN)],
  controllers: [SamplesController],
})
class SignedInModule {}

describe("a signed-in user", () => {
  let url: string;

  beforeAll(async () => {
    const started = await startApp(SignedInModule);
    url = started.url;
    return () => started.app.close();
  });

  const read = (path: string) =>
    fetch(`${url}${path}`, { headers: { Cookie: SESSION_COOKIE } });

  it("may use a route whose permission their role has", async () => {
    expect((await read("/held")).status).toBe(200);
  });

  it("is refused a route whose permission their role lacks", async () => {
    await assertError(await read("/not-held"), "forbidden");
  });
});
