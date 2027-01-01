import {
  changeRole,
  deactivate,
  type PlatformUserRefusal,
} from "../domain/change-platform-user.js";
import type { PlatformRole, PlatformUser } from "../domain/platform-user.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import type { ManagedPlatformUsers } from "./managed-platform-users.js";

export { PlatformUserId };

export type PlatformUserChange = "saved" | "unknown" | PlatformUserRefusal;

/** Changes apply to the user's next request, which reads them again. */
export class ManagePlatformUsers {
  constructor(private readonly users: ManagedPlatformUsers) {}

  list(): Promise<readonly PlatformUser[]> {
    return this.users.list();
  }

  changeRole(
    id: PlatformUserId,
    role: PlatformRole,
  ): Promise<PlatformUserChange> {
    return this.users.change(id, (user, hasOtherAdmin) =>
      changeRole(user, role, hasOtherAdmin),
    );
  }

  deactivate(id: PlatformUserId): Promise<PlatformUserChange> {
    return this.users.change(id, deactivate);
  }
}
