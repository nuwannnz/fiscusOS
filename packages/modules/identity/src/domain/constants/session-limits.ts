const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

export const SESSION_IDLE_LIMIT_MS = 2 * HOUR_MS;

export const SESSION_TOTAL_LIMIT_MS = 12 * HOUR_MS;

export const SECRET_ROTATION_MS = 10 * MINUTE_MS;

/** How long a replaced secret still works, for parallel requests and other tabs. */
export const SECRET_GRACE_MS = MINUTE_MS;
