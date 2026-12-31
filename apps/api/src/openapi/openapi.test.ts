import "reflect-metadata";
import { defineRoute, ERRORS } from "@fiscus-os/contracts";
import { Route } from "@fiscus-os/contracts/nest";
import { Controller, Module } from "@nestjs/common";
import type { OpenAPIObject } from "@nestjs/swagger";
import { beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { createApp } from "../create-app.js";
import { NUMBER_SCHEMA, SAMPLE_SCHEMA } from "../test/constants/openapi.js";
import { STARTUP_TIMEOUT_MS } from "../test/constants/startup.js";
import { startSampleApi } from "../test/helpers/start-sample-api.js";

describe("the API document", () => {
  let document: OpenAPIObject;

  // Outlasts the wait for startup, so its error is the one reported.
  beforeAll(async () => {
    const { url, child } = await startSampleApi();
    try {
      const response = await fetch(`${url}/v1/openapi.json`);
      expect(response.status).toBe(200);
      document = (await response.json()) as OpenAPIObject;
    } finally {
      child.kill("SIGKILL");
    }
  }, STARTUP_TIMEOUT_MS * 2);

  it("is an OpenAPI 3.0 document that lists only the described routes, including its own", () => {
    const routes = Object.entries(document.paths).map(([path, methods]) => [
      path,
      Object.keys(methods).sort(),
    ]);

    expect(document.openapi).toMatch(/^3\.0\./);
    expect(document.info).toMatchObject({
      title: "fiscusOS API",
      version: "1",
    });
    expect(Object.fromEntries(routes)).toStrictEqual({
      "/v1/openapi.json": ["get"],
      "/v1/samples": ["delete", "get", "post"],
      "/v1/samples/{id}": ["patch", "put"],
      "/v1/notes": ["get"],
      "/v1/drafts": ["get"],
    });
  });

  it("describes parameters and query fields with their types, and says which are required", () => {
    const parameters = document.paths["/v1/samples/{id}"]?.patch?.parameters;

    expect(parameters).toHaveLength(2);
    expect(parameters).toEqual(
      expect.arrayContaining([
        { name: "id", in: "path", required: true, schema: NUMBER_SCHEMA },
        { name: "page", in: "query", required: true, schema: NUMBER_SCHEMA },
      ]),
    );
  });

  it("describes a body, including its nested object and list", () => {
    const body = document.paths["/v1/samples/{id}"]?.patch?.requestBody;

    expect(body).toStrictEqual({
      required: true,
      content: { "application/json": { schema: SAMPLE_SCHEMA } },
    });
  });

  it("describes a response, and a 204 without content for a route that has none", () => {
    const samples = document.paths["/v1/samples"];

    expect(samples?.get?.responses["200"]).toMatchObject({
      content: { "application/json": { schema: SAMPLE_SCHEMA } },
    });
    expect(Object.keys(samples?.delete?.responses ?? {})).toStrictEqual([
      "204",
      "default",
    ]);
    expect(samples?.delete?.responses["204"]).not.toHaveProperty("content");
  });

  it("gives every route the error format as its default response", () => {
    const operations = Object.values(document.paths).flatMap((methods) =>
      Object.values(methods as Record<string, { responses: unknown }>),
    );

    expect(operations).toHaveLength(8);
    for (const { responses } of operations) {
      expect(responses).toMatchObject({
        default: {
          content: {
            "application/json": {
              schema: {
                properties: {
                  code: { enum: Object.keys(ERRORS) },
                  message: { type: "string" },
                  requestId: { type: "string" },
                  fields: { type: "array" },
                },
                required: ["code", "message", "requestId"],
              },
            },
          },
        },
      });
    }
  });
});

it("refuses to start when a description has a date", async () => {
  const dated = defineRoute({
    method: "GET",
    path: "/v1/dated",
    access: "public",
    response: z.object({ createdAt: z.date() }),
  });

  @Controller()
  class DatedController {
    @Route(dated)
    read() {
      return { createdAt: new Date() };
    }
  }

  @Module({ controllers: [DatedController] })
  class DatedModule {}

  await expect(createApp(DatedModule)).rejects.toThrow(
    "Date cannot be represented in JSON Schema",
  );
});
