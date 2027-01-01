import { z } from "zod";
import { defineRoute } from "./define-route.js";
import { MANAGE_USERS } from "./constants/access.js";
import { platformRole } from "./platform-role.js";

const parameters = z.strictObject({ id: z.string() });

/** The user is saved even if the email could not be sent, and it can be resent. */
const invitation = z.object({ id: z.string(), isSent: z.boolean() });

export const platformUsersRoute = defineRoute({
  method: "GET",
  path: "/v1/platform/users",
  access: MANAGE_USERS,
  response: z.object({
    users: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        email: z.string(),
        status: z.enum(["invited", "active", "deactivated"]),
        role: platformRole,
      }),
    ),
  }),
});

export const platformInviteUserRoute = defineRoute({
  method: "POST",
  path: "/v1/platform/users",
  access: MANAGE_USERS,
  body: z.strictObject({
    name: z.string(),
    email: z.string(),
    role: platformRole,
    currentPassword: z.string(),
  }),
  response: invitation,
});

/** Cancels the link sent before. */
export const platformResendInvitationRoute = defineRoute({
  method: "POST",
  path: "/v1/platform/users/:id/invitation",
  access: MANAGE_USERS,
  parameters,
  body: z.strictObject({ currentPassword: z.string() }),
  response: invitation,
});

export const platformChangeRoleRoute = defineRoute({
  method: "PUT",
  path: "/v1/platform/users/:id/role",
  access: MANAGE_USERS,
  parameters,
  body: z.strictObject({ role: platformRole, currentPassword: z.string() }),
});

export const platformDeactivateUserRoute = defineRoute({
  method: "POST",
  path: "/v1/platform/users/:id/deactivation",
  access: MANAGE_USERS,
  parameters,
  body: z.strictObject({ currentPassword: z.string() }),
});

// The secret is in the body, because addresses end up in logs.
export const platformAcceptInvitationRoute = defineRoute({
  method: "POST",
  path: "/v1/platform/invitations/accept",
  access: "public",
  body: z.strictObject({ secret: z.string(), password: z.string() }),
});
