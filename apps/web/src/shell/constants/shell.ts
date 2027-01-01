export const APP_NAME = "fiscusOS";

export const PLATFORM_NAME = "fiscusOS platform";

/** Dates are written as 04 Dec 2026, and amounts as 1,150.00. */
export const LOCALE = "en-GB";

/** Shorter waits show nothing, so that the page does not flicker. */
export const LOADING_DELAY_MS = 300;

export const TABS = [
  { id: "/", label: "Home", href: "/" },
  { id: "/status", label: "System status", href: "/status" },
] as const;

export const PLATFORM_TABS = [
  { id: "/platform", label: "Home", href: "/platform" },
] as const;

export const PLATFORM_ADMIN_TABS = [
  ...PLATFORM_TABS,
  { id: "/platform/users", label: "Users", href: "/platform/users" },
] as const;
