import { SignInPlatformUser } from "@fiscus-os/identity";
import type { DatabaseCheck } from "@fiscus-os/system";
import { createAppModule } from "../../app.module.js";

const signInPlatformUser = new SignInPlatformUser(
  { findCredentials: async () => undefined, addFirstAdmin: async () => false },
  { add: async () => {} },
  {
    hash: () => Promise.reject(new Error("Nobody can be added")),
    verify: async () => false,
  },
);

/** The real API's module, without platform users. By default its database answers. */
export const createTestAppModule = (
  databaseCheck: DatabaseCheck = { check: async () => "available" },
) => createAppModule({ databaseCheck, signInPlatformUser });
