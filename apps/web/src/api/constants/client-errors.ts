/** Failures that only the client can see. The API never sends these codes. */
export const CLIENT_ERRORS = {
  unreachable:
    "fiscusOS could not be reached. Check your connection and try again.",
  unexpected_response:
    "fiscusOS answered in a way this page does not understand. Reload the page and try again.",
} as const;
