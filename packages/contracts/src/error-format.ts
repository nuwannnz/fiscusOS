import { z } from "zod";
import { ERRORS } from "./constants/errors.js";

export type ErrorCode = keyof typeof ERRORS;

const invalidField = z.object({ field: z.string(), message: z.string() });

export type InvalidField = z.infer<typeof invalidField>;

export const errorFormat = z.object({
  code: z.enum(Object.keys(ERRORS) as [ErrorCode, ...ErrorCode[]]),
  message: z.string(),
  requestId: z.string(),
  fields: z.array(invalidField).optional(),
});

export const clientErrorFormat = errorFormat.extend({ code: z.string() });
