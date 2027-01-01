/** Methods that never change anything. */
export const SAFE_METHODS: ReadonlySet<string> = new Set([
  "GET",
  "HEAD",
  "OPTIONS",
]);

/** What browsers send for the app's own requests, and for ones typed by a user. */
export const TRUSTED_FETCH_SITES: ReadonlySet<string> = new Set([
  "same-origin",
  "none",
]);
