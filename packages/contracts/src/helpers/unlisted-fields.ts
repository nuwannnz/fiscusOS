import type { z } from "zod";

export function unlistedFields(
  schema: z.core.$ZodType,
): "refused" | "let through" | undefined {
  const def: z.core.$ZodTypeDef = schema._zod.def;
  if (def.type === "record") {
    const { mode } = def as z.core.$ZodRecordDef;
    return mode === "loose" ? "let through" : undefined;
  }
  if (def.type !== "object") return undefined;
  const { catchall } = def as z.core.$ZodObjectDef;
  if (!catchall) return undefined;
  return catchall._zod.def.type === "never" ? "refused" : "let through";
}
