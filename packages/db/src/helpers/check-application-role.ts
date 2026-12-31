import type pg from "pg";
import { APPLICATION_ROLE } from "../constants/database.js";
import {
  PRIVILEGES_QUERY,
  RESTRICTIONS_QUERY,
} from "../constants/privileges.js";
import { findExcessPrivileges } from "./find-excess-privileges.js";

export const checkApplicationRole = async (
  client: pg.ClientBase,
): Promise<void> => {
  // Not current_user: the URL's options can switch a stronger login to the role.
  const { rows } = await client.query("SELECT session_user AS role");
  if (rows[0].role !== APPLICATION_ROLE) {
    throw new Error(`The API connects only as the role ${APPLICATION_ROLE}.`);
  }
  const excess = [];
  for (const query of [PRIVILEGES_QUERY, RESTRICTIONS_QUERY]) {
    excess.push(
      ...(await findExcessPrivileges(client, APPLICATION_ROLE, query)),
    );
  }
  if (excess.length > 0) {
    throw new Error(
      `The role ${APPLICATION_ROLE} has more privileges than allowed: ${excess.join(", ")}.`,
    );
  }
};
