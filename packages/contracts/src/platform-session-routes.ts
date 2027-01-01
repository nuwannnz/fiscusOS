import { z } from "zod";
import { MANAGE_OWN_ACCOUNT } from "./constants/access.js";
import { defineRoute } from "./define-route.js";
import { platformRole } from "./platform-role.js";

/** The caller's own session, and who it belongs to. */
export const platformSessionRoute = defineRoute({
  method: "GET",
  path: "/v1/platform/sessions/current",
  access: MANAGE_OWN_ACCOUNT,
  response: z.object({
    user: z.object({
      id: z.string(),
      name: z.string(),
      role: platformRole,
    }),
  }),
});

export const platformSignOutRoute = defineRoute({
  method: "DELETE",
  path: "/v1/platform/sessions/current",
  access: MANAGE_OWN_ACCOUNT,
});

/** Only the caller's own sessions, without those that have expired. */
export const platformSessionsRoute = defineRoute({
  method: "GET",
  path: "/v1/platform/sessions",
  access: MANAGE_OWN_ACCOUNT,
  response: z.object({
    sessions: z.array(
      z.object({
        id: z.string(),
        createdAt: z.iso.datetime(),
        lastUsedAt: z.iso.datetime(),
        isCurrent: z.boolean(),
      }),
    ),
  }),
});

/** Any of the caller's own sessions. Nobody else's is found. */
export const platformEndSessionRoute = defineRoute({
  method: "DELETE",
  path: "/v1/platform/sessions/:id",
  access: MANAGE_OWN_ACCOUNT,
  parameters: z.strictObject({ id: z.string() }),
});
