export const USER_ID = "00000000-0000-4000-8000-000000000001";
export const ORGANISATION_ID = "00000000-0000-4000-8000-000000000002";
// Long enough for the caller to disconnect first.
export const SLOW_ROUTE_MS = 500;
export const SLOW_REQUEST =
  "GET /log-samples/slow HTTP/1.1\r\nHost: sample\r\n\r\n";

export const REQUEST_ENDED = { level: "info", message: "Request ended" };
export const REQUEST_FAILED = { level: "error", message: "Request failed" };
// More than the network holds for a caller that does not read it.
export const LARGE_RESPONSE_LENGTH = 50_000_000;
