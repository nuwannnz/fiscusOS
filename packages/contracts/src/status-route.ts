import { z } from "zod";
import { defineRoute } from "./define-route.js";

// An answer already shows that the API is available.
export const statusRoute = defineRoute({
  method: "GET",
  path: "/v1/status",
  access: "public",
  response: z.object({ database: z.enum(["available", "unavailable"]) }),
});
