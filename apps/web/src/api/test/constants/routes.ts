import { defineRoute, numberFromText } from "@fiscus-os/contracts";
import { z } from "zod";

export const updateRoute = defineRoute({
  method: "PATCH",
  path: "/v1/samples/:id",
  access: "public",
  parameters: z.object({ id: z.string() }),
  query: z.strictObject({
    page: numberFromText,
    search: z.string().optional(),
  }),
  body: z.strictObject({ name: z.string() }),
  response: z.object({ name: z.string() }),
});

export const readRoute = defineRoute({
  method: "GET",
  path: "/v1/samples",
  access: "public",
  response: z.object({ name: z.string() }),
});

export const removeRoute = defineRoute({
  method: "DELETE",
  path: "/v1/samples/:id",
  access: "public",
  parameters: z.object({ id: z.string() }),
});
