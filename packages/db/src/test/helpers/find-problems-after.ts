import type pg from "pg";
import {
  NON_TENANT_TABLES,
  type NonTenantTable,
} from "../constants/non-tenant-tables.js";
import { findIsolationProblems } from "./find-isolation-problems.js";

export const findProblemsAfter = async (
  client: pg.ClientBase,
  sql: string,
  nonTenantTables: readonly NonTenantTable[] = NON_TENANT_TABLES,
): Promise<string[]> => {
  await client.query("BEGIN");
  try {
    await client.query(sql);
    return await findIsolationProblems(client, nonTenantTables);
  } finally {
    await client.query("ROLLBACK");
  }
};
