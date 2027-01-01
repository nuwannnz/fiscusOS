import "reflect-metadata";
import { Access } from "@fiscus-os/contracts/nest";
import {
  ExpressAdapter,
  type NestExpressApplication,
} from "@nestjs/platform-express";
import { All, Controller, Get, Module, Post, type Type } from "@nestjs/common";
import { describe, expect, it, onTestFinished } from "vitest";
import { createApp } from "./create-app.js";
import {
  PUBLIC_ROUTES,
  type PublicRoute,
} from "./test/constants/public-routes.js";
import { createTestAppModule } from "./test/helpers/create-test-app-module.js";
import { findRouteProblems } from "./test/helpers/find-route-problems.js";

const startWith = async (controller: Type) => {
  @Module({ controllers: [controller] })
  class SampleModule {}

  const app = await createApp(SampleModule);
  onTestFinished(() => app.close());
  return app;
};

const createExpress = () => new ExpressAdapter().getInstance();

const express = (app: NestExpressApplication) =>
  app.getHttpAdapter().getInstance();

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
    const app = await createApp(createTestAppModule());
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

  it.each<[string, (app: NestExpressApplication) => void, string]>([
    [
      "a direct route",
      (app) => express(app).get("/direct", () => {}),
      "GET /direct",
    ],
    [
      "a direct route with the same path as a controller's",
      (app) => express(app).get("/open", () => {}),
      "GET /open",
    ],
    [
      "a router",
      (app) => app.use("/router", createExpress().router),
      "an Express router",
    ],
    [
      "an application",
      (app) => app.use("/application", createExpress()),
      "an Express application",
    ],
    [
      "an application mounted on Express's router",
      (app) => express(app).router.use("/application", createExpress()),
      "an Express application",
    ],
  ])("reports %s, registered directly", async (_name, register, named) => {
    const app = await startWith(DeclaredController);
    register(app);

    expect(
      findRouteProblems(app, [
        { route: "GET /v1/openapi.json", reason: "The API document." },
        { route: "GET /open", reason: "A sample." },
      ]),
    ).toStrictEqual([
      expect.stringContaining(`${named}: is registered directly with Express`),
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
