import type { Availability } from "../domain/system-status.js";

export type { Availability };

export interface DatabaseCheck {
  /** Never fails: a database that cannot be checked is unavailable. */
  check(): Promise<Availability>;
}
