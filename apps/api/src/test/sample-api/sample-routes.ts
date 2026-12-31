import { defineRoute } from "@fiscus-os/contracts";
import { z } from "zod";

const sample = z.object({
  name: z.string(),
  owner: z.object({ name: z.string() }),
  tags: z.array(z.object({ name: z.string() })),
});

export const readSample = defineRoute({
  method: "GET",
  path: "/v1/samples",
  response: sample,
});

export const createSample = defineRoute({
  method: "POST",
  path: "/v1/samples",
  response: sample,
});

export const removeSample = defineRoute({
  method: "DELETE",
  path: "/v1/samples",
});

export const readNote = defineRoute({
  method: "GET",
  path: "/v1/notes",
  response: z.string().nullable(),
});

export const readDraft = defineRoute({
  method: "GET",
  path: "/v1/drafts",
  response: z.string().optional(),
});
