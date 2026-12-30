import { z } from "zod";
import { DATABASE_NAME, MIGRATION_ROLE } from "./constants/database.js";
import {
  ADMIN_URL_EXPECTATION,
  MIGRATION_URL_EXPECTATION,
} from "./constants/settings.js";
import { parsePostgresUrl } from "./helpers/parse-postgres-url.js";

export const setupSettings = z.object({
  DATABASE_ADMIN_URL: z
    .string({ error: ADMIN_URL_EXPECTATION })
    .refine((value) => parsePostgresUrl(value) !== undefined, {
      error: ADMIN_URL_EXPECTATION,
    }),
  DATABASE_MIGRATION_URL: z.string({ error: MIGRATION_URL_EXPECTATION }).refine(
    (value) => {
      const url = parsePostgresUrl(value);
      return url?.role === MIGRATION_ROLE && url.database === DATABASE_NAME;
    },
    { error: MIGRATION_URL_EXPECTATION },
  ),
});

export const migrateSettings = setupSettings.pick({
  DATABASE_MIGRATION_URL: true,
});

export const readSettings = <Schema extends z.ZodType>(
  schema: Schema,
  environment: NodeJS.ProcessEnv,
): z.output<Schema> => {
  const present = Object.fromEntries(
    Object.entries(environment).filter(([, value]) => value !== ""),
  );
  const result = schema.safeParse(present);
  if (result.success) return result.data;
  const problems = result.error.issues.map(
    (issue) => `- ${issue.path.join(".")}: ${issue.message}`,
  );
  throw new Error(["Invalid configuration:", ...problems].join("\n"));
};
