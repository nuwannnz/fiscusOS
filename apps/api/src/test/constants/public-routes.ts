export type PublicRoute = { route: string; reason: string };

// The product owner reviews every addition.
export const PUBLIC_ROUTES: readonly PublicRoute[] = [
  {
    route: "GET /health",
    reason:
      "Hosting tools check it without signing in. It says only that the API runs.",
  },
  {
    route: "GET /v1/openapi.json",
    reason:
      "The document of the public API. The code is open source, so it reveals nothing new.",
  },
  {
    route: "GET /v1/status",
    reason:
      "People check it when they cannot sign in. It says only whether the database answers.",
  },
  {
    route: "POST /v1/platform/sessions",
    reason:
      "Platform users sign in here, so they cannot be signed in yet. Every refusal looks the same.",
  },
  {
    route: "POST /v1/platform/password-resets",
    reason:
      "A user who forgot their password cannot sign in. Every address gets the same answer, and repeated requests have to wait.",
  },
  {
    route: "POST /v1/platform/password-resets/complete",
    reason:
      "A user who forgot their password cannot sign in. It needs the secret from their email.",
  },
  {
    route: "POST /v1/platform/invitations/accept",
    reason:
      "An invited user sets their first password here, so they cannot sign in yet. It needs the secret from their email.",
  },
];
