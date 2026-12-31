import { z } from "zod";

export function listSchemas(
  schema: z.core.$ZodType,
  seen = new Set<z.core.$ZodType>(),
): Set<z.core.$ZodType> {
  if (!seen.has(schema)) {
    seen.add(schema);
    const def: z.core.$ZodTypeDef = schema._zod.def;
    const children: unknown[] = Object.values(def).flat();
    if ("shape" in def) children.push(...Object.values(def.shape as object));
    if (def.type === "lazy") {
      children.push((schema as z.core.$ZodLazy)._zod.innerType);
    }
    // A property check holds a schema, but is not one itself.
    for (const check of def.checks ?? []) {
      if (check instanceof z.core.$ZodCheckProperty) {
        children.push(check._zod.def.schema);
      }
    }
    for (const child of children) {
      if (child instanceof z.core.$ZodType) listSchemas(child, seen);
    }
  }
  return seen;
}
