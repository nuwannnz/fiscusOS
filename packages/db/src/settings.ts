import { z } from "zod";
import {
  APPLICATION_ROLE,
  MIGRATION_ROLE,
  PLATFORM_ROLE,
} from "./constants/database.js";
import { ADMIN_URL_EXPECTATION } from "./constants/settings.js";
import { parsePostgresUrl } from "./helpers/parse-postgres-url.js";
import { roleUrl } from "./helpers/role-url.js";

export const applicationUrl = roleUrl(APPLICATION_ROLE);

export const platformUrl = roleUrl(PLATFORM_ROLE);

export const setupSettings = z.object({
  DATABASE_ADMIN_URL: z
    .string({ error: ADMIN_URL_EXPECTATION })
    .refine((value) => parsePostgresUrl(value) !== undefined, {
      error: ADMIN_URL_EXPECTATION,
    }),
  DATABASE_MIGRATION_URL: roleUrl(MIGRATION_ROLE),
  DATABASE_APPLICATION_URL: applicationUrl,
  DATABASE_PLATFORM_URL: platformUrl,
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
