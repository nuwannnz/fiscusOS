import {
  applyDecorators,
  HttpCode,
  RequestMapping,
  RequestMethod,
} from "@nestjs/common";
import type { RouteDescription, RouteResult } from "../route-description.js";
import { checkResponse } from "./helpers/check-response.js";

export type RouteMethod<Description extends RouteDescription> = () =>
  RouteResult<Description> | Promise<RouteResult<Description>>;

export const Route = <Description extends RouteDescription>(
  route: Description,
) => {
  const decorate = applyDecorators(
    RequestMapping({ method: RequestMethod[route.method], path: route.path }),
    HttpCode(route.response ? 200 : 204),
    ...(route.response ? [checkResponse(route, route.response)] : []),
  );
  return <Method extends RouteMethod<Description>>(
    target: object,
    key: string | symbol,
    descriptor: TypedPropertyDescriptor<Method> &
      (Parameters<Method> extends [] ? unknown : never),
  ) => decorate(target, key, descriptor);
};
