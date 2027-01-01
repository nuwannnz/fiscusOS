import type { PlatformUserRefusal } from "../domain/change-platform-user.js";
import type { PlatformUser } from "../domain/platform-user.js";
import type { PlatformUserId } from "../domain/value-objects/platform-user-id.js";

export interface ManagedPlatformUsers {
  /** Everyone, by name. */
  list(): Promise<readonly PlatformUser[]>;
  /**
   * Saves the role and status that `decide` returns. Decides one change at a
   * time, so that two admins cannot remove each other together. Deactivating a
   * user also ends their sessions and links.
   */
  change(
    id: PlatformUserId,
    decide: (
      user: PlatformUser,
      hasOtherAdmin: boolean,
    ) => PlatformUser | PlatformUserRefusal,
  ): Promise<"saved" | "unknown" | PlatformUserRefusal>;
}
