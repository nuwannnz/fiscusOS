import { z } from "zod";
import { defineRoute } from "./define-route.js";

/** The caller's own session, and who it belongs to. */
export const platformSessionRoute = defineRoute({
  method: "GET",
  path: "/v1/platform/sessions/current",
  access: { permission: "own-platform-account.manage" },
  response: z.object({
    user: z.object({
      id: z.string(),
      name: z.string(),
      role: z.enum(["platform-admin", "platform-staff"]),
    }),
  }),
});

export const platformSignOutRoute = defineRoute({
  method: "DELETE",
  path: "/v1/platform/sessions/current",
  access: { permission: "own-platform-account.manage" },
});
