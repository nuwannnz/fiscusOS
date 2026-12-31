import "reflect-metadata";
import { Access } from "@fiscus-os/contracts/nest";
import { All, Controller, Get, Module, Post, type Type } from "@nestjs/common";
import { describe, expect, it, onTestFinished } from "vitest";
import { AppModule } from "./app.module.js";
import { createApp } from "./create-app.js";
import {
  PUBLIC_ROUTES,
  type PublicRoute,
} from "./test/constants/public-routes.js";
import { findRouteProblems } from "./test/helpers/find-route-problems.js";

const startWith = async (controller: Type) => {
  @Module({ controllers: [controller] })
  class SampleModule {}

  const app = await createApp(SampleModule);
  onTestFinished(() => app.close());
  return app;
};

// Every app from createApp also serves its document.
const findProblems = async (controller: Type, listed: PublicRoute[] = []) =>
  findRouteProblems(await startWith(controller), [
    { route: "GET /v1/openapi.json", reason: "The API document." },
    ...listed,
  ]);

@Controller()
class DeclaredController {
  @Get("open")
  @Access("public")
  open() {}

  @Get("closed")
  @Access({ permission: "samples.read" })
  closed() {}
}

@Controller()
class UndeclaredController {
  @Get("missing")
  missing() {}

  @Post("unknown")
  @Access("everyone" as "public")
  unknown() {}
}

describe("the routes of the real API", () => {
  it("are public only where approved", async () => {
    const app = await createApp(AppModule);
    onTestFinished(() => app.close());

    expect(findRouteProblems(app, PUBLIC_ROUTES)).toStrictEqual([]);
  });
});

describe("the check of public routes", () => {
  it("passes a listed public route, and a route that needs a permission", async () => {
    const listed = [{ route: "GET /open", reason: "A sample." }];

    expect(await findProblems(DeclaredController, listed)).toStrictEqual([]);
  });

  it("reports a route that declares no access, and one whose access is not recognised", async () => {
    expect(await findProblems(UndeclaredController)).toStrictEqual([
      expect.stringContaining("GET /missing: declares no access"),
      expect.stringContaining("POST /unknown: declares no access"),
    ]);
  });

  it("reports a public route that is not listed", async () => {
    expect(await findProblems(DeclaredController)).toStrictEqual([
      expect.stringContaining("GET /open: is public, but is not in"),
    ]);
  });

  it("reports a public route for every HTTP method that it answers", async () => {
    @Controller()
    class AnyMethodController {
      @All("any")
      @Access("public")
      any() {}
    }

    const problems = await findProblems(AnyMethodController);

    expect(problems).toContainEqual(expect.stringContaining("GET /any: "));
    expect(problems).toContainEqual(expect.stringContaining("DELETE /any: "));
  });

  it("reports a listed route that does not exist, one that needs a permission, and a missing reason", async () => {
    const problems = await findProblems(DeclaredController, [
      { route: "GET /absent", reason: "A sample." },
      { route: "GET /closed", reason: "A sample." },
      { route: "GET /open", reason: "" },
      { route: "GET /v1/openapi.json", reason: "  " },
    ]);

    expect(problems).toStrictEqual([
      expect.stringContaining("GET /absent: is in public-routes.ts, but"),
      expect.stringContaining("GET /closed: is in public-routes.ts, but"),
      expect.stringContaining("GET /open: has no reason"),
      expect.stringContaining("GET /v1/openapi.json: has no reason"),
    ]);
  });

  it("reports every problem together", async () => {
    @Controller()
    class MixedController {
      @Get("missing")
      missing() {}

      @Get("open")
      @Access("public")
      open() {}
    }

    const problems = await findProblems(MixedController, [
      { route: "GET /absent", reason: "" },
    ]);

    expect(problems).toStrictEqual([
      expect.stringContaining("GET /missing: declares no access"),
      expect.stringContaining("GET /open: is public, but is not in"),
      expect.stringContaining("GET /absent: is in public-routes.ts, but"),
      expect.stringContaining("GET /absent: has no reason"),
    ]);
  });
});
