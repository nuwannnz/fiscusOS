import {
  Body,
  createParamDecorator,
  type ExecutionContext,
  Param,
  Query,
} from "@nestjs/common";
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
  // The API document sees only NestJS's own decorators. What they read is
  // unchecked, so it is dropped.
  const pipes = [{ transform: () => undefined }];
  if (route.parameters) {
    Param({ schema: route.parameters, pipes })(target, key, 1);
  }
  if (route.query) {
    Query({ schema: route.query, pipes })(target, key, 2);
  }
  if (route.body) {
    Body({ schema: route.body, pipes })(target, key, 3);
  }
};
