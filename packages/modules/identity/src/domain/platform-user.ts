import type { EmailAddress } from "./value-objects/email-address.js";
import type { PlatformUserId } from "./value-objects/platform-user-id.js";
import type { PlatformUserName } from "./value-objects/platform-user-name.js";

export type PlatformRole = "platform-admin" | "platform-staff";

export type PlatformUserStatus = "invited" | "active" | "deactivated";

/** Operates the deployment, and belongs to no organisation. */
export interface PlatformUser {
  readonly id: PlatformUserId;
  readonly name: PlatformUserName;
  readonly email: EmailAddress;
  readonly status: PlatformUserStatus;
  readonly role: PlatformRole;
}
