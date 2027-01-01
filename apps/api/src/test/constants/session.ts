import type { PlatformSessions, SessionUser } from "@fiscus-os/identity";

/** Well formed, so that only the stored sessions decide whether it is valid. */
export const SESSION_COOKIE = `__Host-fiscus_platform_session=00000000-0000-4000-8000-000000000003.${"a".repeat(43)}`;

const USER = {
  id: "user-1",
  name: "Ada",
  status: "active",
  role: "platform-admin",
} as unknown as SessionUser;

/** Accepts every well-formed cookie. */
export const SIGNED_IN: PlatformSessions = {
  add: async () => {},
  findUser: async () => USER,
  end: async () => {},
};
