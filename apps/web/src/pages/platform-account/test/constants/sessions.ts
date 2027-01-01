import type { OwnSession } from "../../load-sessions.js";

export const CURRENT: OwnSession = {
  id: "id-of-current",
  createdAt: "2027-01-01T08:00:00.000Z",
  lastUsedAt: "2027-01-01T09:30:00.000Z",
  isCurrent: true,
};

export const OTHER: OwnSession = {
  id: "id-of-other",
  createdAt: "2026-12-31T22:15:00.000Z",
  lastUsedAt: "2026-12-31T23:45:00.000Z",
  isCurrent: false,
};
