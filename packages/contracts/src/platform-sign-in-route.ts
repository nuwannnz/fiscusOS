import { z } from "zod";
import { defineRoute } from "./define-route.js";

// The fields accept any text, so that a wrong one fails like a wrong password.
export const platformSignInRoute = defineRoute({
  method: "POST",
  path: "/v1/platform/sessions",
  access: "public",
  body: z.strictObject({ email: z.string(), password: z.string() }),
});
