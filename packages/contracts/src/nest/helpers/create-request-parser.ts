import { BadRequestException } from "@nestjs/common";
import { z } from "zod";
import type { RouteDescription } from "../../route-description.js";
import { hasBody, type ReceivedRequest } from "./has-body.js";

export const createRequestParser = (route: RouteDescription) => {
  // One object, so that one pass finds the problems of every part.
  const schema = z.object({
    params: route.parameters ?? z.strictObject({}),
    query: route.query ?? z.strictObject({}),
    body: route.body ?? z.undefined({ error: "This route takes no body" }),
  });
  return (
    request: ReceivedRequest & {
      params?: unknown;
      query?: unknown;
      body?: unknown;
    },
  ) => {
    const sent = hasBody(request);
    // Express leaves a body in a format it does not know unread.
    if (sent && request.body === undefined) {
      throw new BadRequestException(
        "The body is in a format that cannot be read",
      );
    }
    const { params, query } = request;
    const body = sent ? request.body : undefined;
    const checked = schema.safeParse({ params, query, body });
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
      ...(route.body && { body: checked.data.body }),
    };
  };
};
