import { platformUsers } from "@fiscus-os/db";
import type { PlatformUser } from "../../domain/platform-user.js";
import { EmailAddress } from "../../domain/value-objects/email-address.js";
import { PlatformUserId } from "../../domain/value-objects/platform-user-id.js";
import { PlatformUserName } from "../../domain/value-objects/platform-user-name.js";

/** Everything about a user except their password hash. */
export const USER_COLUMNS = {
  id: platformUsers.id,
  name: platformUsers.name,
  email: platformUsers.email,
  status: platformUsers.status,
  role: platformUsers.role,
};

type PlatformUserRow = Pick<
  typeof platformUsers.$inferSelect,
  keyof typeof USER_COLUMNS
>;

export const toPlatformUser = ({
  id,
  name,
  email,
  status,
  role,
}: PlatformUserRow): PlatformUser => ({
  id: PlatformUserId.from(id),
  name: PlatformUserName.from(name),
  email: EmailAddress.from(email),
  status,
  role,
});

export const toPlatformUserRow = ({
  id,
  name,
  email,
  status,
  role,
}: PlatformUser): PlatformUserRow => ({
  id: id.toString(),
  name: name.toString(),
  email: email.toString(),
  status,
  role,
});
