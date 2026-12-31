import { z } from "zod";

export const nestSchema = (schema: z.ZodType): z.ZodType[] => [
  schema,
  z.object({ field: schema }),
  z.array(schema),
  z.object({ field: schema.optional() }),
];
