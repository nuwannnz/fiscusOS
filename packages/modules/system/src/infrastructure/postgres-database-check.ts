import type { DatabasePool } from "@fiscus-os/db";
import { logger } from "@fiscus-os/logger";
import type { DatabaseCheck } from "../application/database-check.js";
import type { Availability } from "../domain/system-status.js";
import { CHECK_QUERY } from "./constants/check-query.js";

export class PostgresDatabaseCheck implements DatabaseCheck {
  private running: Promise<Availability> | undefined;

  constructor(private readonly pool: Pick<DatabasePool, "query">) {}

  // Anyone can ask, so callers share one check and use one connection at most.
  check(): Promise<Availability> {
    this.running ??= this.run().finally(() => {
      this.running = undefined;
    });
    return this.running;
  }

  private async run(): Promise<Availability> {
    try {
      await this.pool.query(CHECK_QUERY);
      return "available";
    } catch (error) {
      logger.error("Database check failed", { error });
      return "unavailable";
    }
  }
}
