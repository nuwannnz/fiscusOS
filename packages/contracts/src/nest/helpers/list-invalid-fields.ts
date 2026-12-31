import type { z } from "zod";
import type { InvalidField } from "../../error-format.js";
import { UNLISTED_FIELD_MESSAGE } from "../constants/messages.js";

export const listInvalidFields = (issues: z.core.$ZodIssue[]): InvalidField[] =>
  issues.flatMap((issue) =>
    // Zod's message names all the unlisted fields of an object at once.
    issue.code === "unrecognized_keys"
      ? issue.keys.map((key) => ({
          field: [...issue.path, key].join("."),
          message: UNLISTED_FIELD_MESSAGE,
        }))
      : [{ field: issue.path.join("."), message: issue.message }],
  );
