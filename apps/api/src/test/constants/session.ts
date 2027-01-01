import type {
  PlatformSessions,
  UsedPlatformSession,
} from "@fiscus-os/identity";

/** Well formed, so that only the stored sessions decide whether it is valid. */
export const SESSION_COOKIE = `__Host-fiscus_platform_session=00000000-0000-4000-8000-000000000003.${"a".repeat(43)}`;

const USED = {
  user: {
    id: "user-1",
    name: "Ada",
    status: "active",
    role: "platform-admin",
  },
  use: { outcome: "accepted" },
} as unknown as UsedPlatformSession;

/** Accepts every well-formed cookie. */
export const SIGNED_IN: PlatformSessions = {
  add: async () => true,
  list: async () => [],
  use: async () => USED,
  end: async () => true,
};
