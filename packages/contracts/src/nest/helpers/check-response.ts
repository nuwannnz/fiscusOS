import { applyDecorators, Header, UseInterceptors } from "@nestjs/common";
import { map } from "rxjs";
import type { z } from "zod";
import type { RouteDescription } from "../../route-description.js";

export const checkResponse = (route: RouteDescription, schema: z.ZodType) =>
  applyDecorators(
    UseInterceptors({
      intercept: (_context, next) =>
        next.handle().pipe(
          map((result) => {
            const checked = schema.safeParse(result);
            if (!checked.success || checked.data === undefined) {
              // NestJS logs this, so it must never hold the value.
              throw new Error(
                `${route.method} ${route.path}: the response does not match its description`,
              );
            }
            return JSON.stringify(checked.data);
          }),
        ),
    }),
    // Express would otherwise send text as HTML.
    Header("Content-Type", "application/json"),
  );
