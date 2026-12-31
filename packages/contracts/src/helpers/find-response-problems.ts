import type { z } from "zod";
import { VALUE_CHANGING_TYPES } from "../constants/value-changing-types.js";
import type { RouteDescription } from "../route-description.js";
import { listSchemas } from "./list-schemas.js";
import { unlistedFields } from "./unlisted-fields.js";

const changesValue = (schema: z.core.$ZodType): boolean => {
  const def: z.core.$ZodTypeDef & { format?: string } = schema._zod.def;
  return (
    VALUE_CHANGING_TYPES.has(def.type) ||
    def.format === "url" ||
    // Zod trims and changes case with this check, which is not a schema.
    (def.checks ?? []).some((check) => check._zod.def.check === "overwrite")
  );
};

export function findResponseProblems({ response }: RouteDescription): string[] {
  const schemas = response ? [...listSchemas(response)] : [];
  const unlisted = new Set(schemas.map(unlistedFields));
  return [
    unlisted.has("refused") && "refuses unlisted fields",
    unlisted.has("let through") && "lets unlisted fields through",
    schemas.some(changesValue) && "changes a value",
  ].filter((problem) => problem !== false);
}
