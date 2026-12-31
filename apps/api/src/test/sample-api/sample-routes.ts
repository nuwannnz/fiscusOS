import { defineRoute, numberFromText } from "@fiscus-os/contracts";
import { z } from "zod";

const sample = z.object({
  name: z.string(),
  owner: z.object({ name: z.string() }),
  tags: z.array(z.object({ name: z.string() })),
});

export const readSample = defineRoute({
  method: "GET",
  path: "/v1/samples",
  access: "public",
  response: sample,
});

export const createSample = defineRoute({
  method: "POST",
  path: "/v1/samples",
  access: "public",
  response: sample,
});

export const removeSample = defineRoute({
  method: "DELETE",
  path: "/v1/samples",
  access: "public",
});

export const readNote = defineRoute({
  method: "GET",
  path: "/v1/notes",
  access: "public",
  response: z.string().nullable(),
});

export const readDraft = defineRoute({
  method: "GET",
  path: "/v1/drafts",
  access: "public",
  response: z.string().optional(),
});

const parameters = z.object({ id: numberFromText });
const query = z.strictObject({ page: numberFromText });
const body = z.strictObject({
  name: z.string(),
  owner: z.strictObject({ name: z.string() }),
  tags: z.array(z.strictObject({ name: z.string() })),
});

export const updateSample = defineRoute({
  method: "PATCH",
  path: "/v1/samples/:id",
  access: "public",
  parameters,
  query,
  body,
  response: z.object({
    parameters: z.object({ id: z.number() }),
    query: z.object({ page: z.number() }),
    body: sample,
  }),
});

export const ignoreInputs = defineRoute({
  method: "PUT",
  path: "/v1/samples/:id",
  access: "public",
  parameters,
  query,
  body,
});
