import { z } from "zod";
import { defineRoute } from "./define-route.js";

// A map of any values adds no named schemas that could replace another route's.
export const openApiRoute = defineRoute({
  method: "GET",
  path: "/v1/openapi.json",
  access: "public",
  response: z.record(z.string(), z.unknown()),
});
