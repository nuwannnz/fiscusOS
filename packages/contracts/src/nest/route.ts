import {
  applyDecorators,
  HttpCode,
  RequestMapping,
  RequestMethod,
} from "@nestjs/common";
import type { RouteDescription } from "../route-description.js";

export const Route = (route: RouteDescription) =>
  applyDecorators(
    RequestMapping({ method: RequestMethod[route.method], path: route.path }),
    HttpCode(route.response ? 200 : 204),
  );
