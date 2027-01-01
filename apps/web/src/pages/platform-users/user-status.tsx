import { StatusChip } from "@fiscus-os/ui";
import { STATUSES } from "./constants/platform-users.js";
import type { ManagedUser } from "./load-platform-users.js";

export const UserStatus = ({ status }: Pick<ManagedUser, "status">) => {
  const { label, tone } = STATUSES[status];
  return <StatusChip tone={tone}>{label}</StatusChip>;
};
