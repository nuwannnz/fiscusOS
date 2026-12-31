import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { run } from "../test/access-samples/access-samples.module.js";
import { MistakenDeclarationsModule } from "../test/access-samples/mistaken-declarations.module.js";
import { assertError } from "../test/helpers/assert-error.js";
import { startApp } from "../test/helpers/start-app.js";

describe("mistakes in declared access", () => {
  let url: string;

  beforeAll(async () => {
    const started = await startApp(MistakenDeclarationsModule);
    url = started.url;
    return () => started.app.close();
  });

  beforeEach(() => {
    run.mockClear();
  });

  it.each([
    ["an unknown access value", "/mistaken/unknown"],
    ["an empty permission", "/mistaken/empty"],
    ["access forced onto the controller class", "/class"],
    ["access forced onto its parent class", "/child"],
    ["a replaced method that declares nothing", "/shared/replaced"],
  ])("refuses %s without running the method", async (_name, path) => {
    await assertError(await fetch(`${url}${path}`), "forbidden");
    expect(run).not.toHaveBeenCalled();
  });

  it("answers an inherited public method", async () => {
    const response = await fetch(`${url}/shared/inherited`);

    expect(response.status).toBe(200);
    expect(run).toHaveBeenCalledOnce();
  });

  it("returns internal_error, without running the method, when reading the access fails", async () => {
    const response = await fetch(`${url}/mistaken/failing`);

    await assertError(response, "internal_error");
    expect(run).not.toHaveBeenCalled();
  });
});
