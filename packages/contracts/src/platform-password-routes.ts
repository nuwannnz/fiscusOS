import { z } from "zod";
import { MANAGE_OWN_ACCOUNT } from "./constants/access.js";
import { defineRoute } from "./define-route.js";

/** Ends the caller's other sessions. */
export const platformChangePasswordRoute = defineRoute({
  method: "PUT",
  path: "/v1/platform/password",
  access: MANAGE_OWN_ACCOUNT,
  body: z.strictObject({
    currentPassword: z.string(),
    newPassword: z.string(),
  }),
});

/** Answers in the same way whether or not the email address belongs to a user. */
export const platformRequestPasswordResetRoute = defineRoute({
  method: "POST",
  path: "/v1/platform/password-resets",
  access: "public",
  body: z.strictObject({ email: z.string() }),
});

// The secret is in the body, because addresses end up in logs.
/** Ends all sessions of the user that the link was sent to. */
export const platformResetPasswordRoute = defineRoute({
  method: "POST",
  path: "/v1/platform/password-resets/complete",
  access: "public",
  body: z.strictObject({ secret: z.string(), password: z.string() }),
});
