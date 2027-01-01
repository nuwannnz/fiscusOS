// Browsers accept the __Host- prefix only for a cookie of the exact host.
export const PLATFORM_SESSION_COOKIE = "__Host-fiscus_platform_session";

// Without an expiry, it also ends with the browser session.
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "strict",
  path: "/",
} as const;
