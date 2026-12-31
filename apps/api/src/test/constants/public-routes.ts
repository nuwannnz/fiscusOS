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
];
