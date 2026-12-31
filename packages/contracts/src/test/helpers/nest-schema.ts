import { z } from "zod";

export const nestSchema = (
  schema: z.ZodType,
  wrap: (shape: z.ZodRawShape) => z.ZodType = z.object,
): z.ZodType[] => [
  schema,
  wrap({ field: schema }),
  z.array(schema),
  wrap({ field: schema.optional() }),
];
