import type { z } from "zod";
import type { RouteDescription } from "../route-description.js";
import { listSchemas } from "./list-schemas.js";
import { unlistedFields } from "./unlisted-fields.js";

const ignoresFields = (schema: z.core.$ZodType): boolean =>
  schema._zod.def.type === "object" && unlistedFields(schema) === undefined;

const coerces = (schema: z.core.$ZodType): boolean => {
  const def: z.core.$ZodTypeDef & { coerce?: boolean } = schema._zod.def;
  return def.coerce === true;
};

export function findRequestProblems(route: RouteDescription): string[] {
  const parts = ["parameters", "query", "body", "response"] as const;
  return parts.flatMap((part) => {
    const root = route[part];
    const schemas = root ? [...listSchemas(root)] : [];
    // Parameters are checked against the path, and responses strip fields.
    const fields = part === "query" || part === "body" ? schemas : [];
    return [
      fields.some(ignoresFields) && `the ${part} ignores unlisted fields`,
      fields.some((schema) => unlistedFields(schema) === "let through") &&
        `the ${part} lets unlisted fields through`,
      schemas.some(coerces) && `the ${part} uses coercion`,
    ].filter((problem) => problem !== false);
  });
}
