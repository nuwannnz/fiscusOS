import type { PlatformSessions } from "@fiscus-os/identity";
import type { DatabaseCheck } from "@fiscus-os/system";
import { createAppModule } from "../../app.module.js";
import { createIdentity } from "../../create-identity.js";

const NO_SESSIONS: PlatformSessions = {
  add: async () => {},
  use: async () => undefined,
  end: async () => {},
};

/** The real API's module. By default its database answers and nobody can sign in. */
export const createTestAppModule = (
  databaseCheck: DatabaseCheck = { check: async () => "available" },
  sessions = NO_SESSIONS,
) =>
  createAppModule({
    databaseCheck,
    identity: createIdentity({
      sessions,
      users: {
        findCredentials: async () => undefined,
        addFirstAdmin: async () => false,
      },
      managedUsers: { list: async () => [], change: async () => "unknown" },
      invitations: {
        add: async () => false,
        renew: async () => "unknown",
        isOpen: async () => false,
        accept: async () => undefined,
      },
      attempts: { start: async () => true, succeed: async () => {} },
      hasher: {
        hash: () => Promise.reject(new Error("Nobody can be added")),
        verify: async () => false,
      },
      emails: { sendInvitation: async () => false },
    }),
  });
