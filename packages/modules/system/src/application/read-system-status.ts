import type { SystemStatus } from "../domain/system-status.js";
import type { DatabaseCheck } from "./database-check.js";

export class ReadSystemStatus {
  constructor(private readonly databaseCheck: DatabaseCheck) {}

  async execute(): Promise<SystemStatus> {
    return { database: await this.databaseCheck.check() };
  }
}
