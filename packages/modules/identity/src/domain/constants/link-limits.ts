import type { OneTimeLinkPurpose } from "../one-time-link.js";

export const LINK_LIFETIME_HOURS: Readonly<Record<OneTimeLinkPurpose, number>> =
  {
    invitation: 72,
    "email-verification": 72,
    "password-reset": 1,
  };
