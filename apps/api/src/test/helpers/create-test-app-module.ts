import {
  EndPlatformSession,
  FindPlatformSession,
  type PlatformSessions,
  SignInPlatformUser,
} from "@fiscus-os/identity";
import { PlatformAccess } from "@fiscus-os/identity/http";
import type { DatabaseCheck } from "@fiscus-os/system";
import { createAppModule } from "../../app.module.js";

const NO_SESSIONS: PlatformSessions = {
  add: async () => {},
  findUser: async () => undefined,
  end: async () => {},
};

const signInPlatformUser = new SignInPlatformUser(
  { findCredentials: async () => undefined, addFirstAdmin: async () => false },
  NO_SESSIONS,
  {
    hash: () => Promise.reject(new Error("Nobody can be added")),
    verify: async () => false,
  },
  { start: async () => true, succeed: async () => {} },
);

/** The real API's module. By default its database answers and nobody can sign in. */
export const createTestAppModule = (
  databaseCheck: DatabaseCheck = { check: async () => "available" },
  sessions = NO_SESSIONS,
) =>
  createAppModule({
    databaseCheck,
    signInPlatformUser,
    platformAccess: new PlatformAccess(new FindPlatformSession(sessions)),
    endPlatformSession: new EndPlatformSession(sessions),
  });
