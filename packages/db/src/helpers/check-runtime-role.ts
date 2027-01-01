import type pg from "pg";
import {
  PRIVILEGES_QUERY,
  RESTRICTIONS_QUERY,
} from "../constants/privileges.js";
import { findExcessPrivileges } from "./find-excess-privileges.js";

export const checkRuntimeRole = async (
  client: pg.ClientBase,
  role: string,
): Promise<void> => {
  // Not current_user: the URL's options can switch a stronger login to the role.
  const { rows } = await client.query("SELECT session_user AS role");
  if (rows[0].role !== role) {
    throw new Error(`The API connects only as the role ${role}.`);
  }
  const excess = [];
  for (const query of [PRIVILEGES_QUERY, RESTRICTIONS_QUERY]) {
    excess.push(...(await findExcessPrivileges(client, role, query)));
  }
  if (excess.length > 0) {
    throw new Error(
      `The role ${role} has more privileges than allowed: ${excess.join(", ")}.`,
    );
  }
};
