import {
  applyDecorators,
  HttpCode,
  RequestMapping,
  RequestMethod,
} from "@nestjs/common";
import type {
  RouteDescription,
  RouteInputs,
  RouteResult,
} from "../route-description.js";
import { Access } from "./access.js";
import { documentRoute } from "./document-route.js";
import { attachInputs } from "./helpers/attach-inputs.js";
import { checkResponse } from "./helpers/check-response.js";

export type RouteMethod<Description extends RouteDescription> = (
  inputs: RouteInputs<Description>,
) => RouteResult<Description> | Promise<RouteResult<Description>>;

export const Route = <Description extends RouteDescription>(
  route: Description,
) => {
  const decorate = applyDecorators(
    RequestMapping({ method: RequestMethod[route.method], path: route.path }),
    HttpCode(route.response ? 200 : 204),
    (target: object, key: string | symbol) => attachInputs(route, target, key),
    documentRoute(route),
    Access(route.access),
    ...(route.response ? [checkResponse(route, route.response)] : []),
  );
  return <Method extends RouteMethod<Description>>(
    target: object,
    key: string | symbol,
    descriptor: TypedPropertyDescriptor<Method> &
      (Parameters<Method> extends [unknown?] ? unknown : never),
  ) => decorate(target, key, descriptor);
};
