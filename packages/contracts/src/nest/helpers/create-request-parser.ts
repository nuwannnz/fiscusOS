import { BadRequestException } from "@nestjs/common";
import { z } from "zod";
import type { RouteDescription } from "../../route-description.js";

export const createRequestParser = (route: RouteDescription) => {
  // One object, so that one pass finds the problems of both parts.
  const schema = z.object({
    params: route.parameters ?? z.strictObject({}),
    query: route.query ?? z.strictObject({}),
  });
  return (request: unknown) => {
    const checked = schema.safeParse(request);
    if (!checked.success) {
      throw new BadRequestException(
        checked.error.issues.map(
          (issue) => `${issue.path.join(".")}: ${issue.message}`,
        ),
      );
    }
    return {
      ...(route.parameters && { parameters: checked.data.params }),
      ...(route.query && { query: checked.data.query }),
    };
  };
};
