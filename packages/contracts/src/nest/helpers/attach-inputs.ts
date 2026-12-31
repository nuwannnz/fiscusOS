import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { RouteDescription } from "../../route-description.js";
import { createRequestParser } from "./create-request-parser.js";

export const attachInputs = (
  route: RouteDescription,
  target: object,
  key: string | symbol,
) => {
  const parse = createRequestParser(route);
  const Inputs = createParamDecorator(
    (_data: unknown, context: ExecutionContext) =>
      parse(context.switchToHttp().getRequest()),
  );
  Inputs()(target, key, 0);
};
