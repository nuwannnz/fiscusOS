import { z } from "zod";
import { DATABASE_NAME } from "../constants/database.js";
import { parsePostgresUrl } from "./parse-postgres-url.js";

export const roleUrl = (role: string) => {
  const error = `Expected a postgres:// URL for the role ${role}, with a password and the database ${DATABASE_NAME}`;
  return z.string({ error }).refine(
    (value) => {
      const url = parsePostgresUrl(value);
      return url?.role === role && url.database === DATABASE_NAME;
    },
    { error },
  );
};
