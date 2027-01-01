// @vitest-environment node
import { fileURLToPath } from "node:url";
import { build, type Rolldown } from "vite";
import { expect, it } from "vitest";

it("a build of the client contains no NestJS code", async () => {
  const entry = fileURLToPath(new URL("./call-api.ts", import.meta.url));
  const results = (await build({
    configFile: false,
    logLevel: "silent",
    build: { write: false, lib: { entry, formats: ["es"] } },
  })) as Rolldown.RolldownOutput[];
  const modules = results
    .flatMap(({ output }) => output)
    .flatMap((file) => (file.type === "chunk" ? file.moduleIds : []));

  expect(modules).toContainEqual(expect.stringContaining("contracts/dist"));
  expect(modules).toContainEqual(expect.stringContaining("zod"));
  expect(
    modules.filter((id) => /nestjs|reflect-metadata|dist\/nest\//.test(id)),
  ).toEqual([]);
});
