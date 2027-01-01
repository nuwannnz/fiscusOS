import { ROLE_NAMES } from "../../platform/constants/platform.js";

export const ROLE_OPTIONS = Object.entries(ROLE_NAMES).map(([id, label]) => ({
  id,
  label,
}));

export const STATUSES = {
  invited: { label: "Invited", tone: "info" },
  active: { label: "Active", tone: "positive" },
  deactivated: { label: "Deactivated", tone: "neutral" },
} as const;
