import { SetMetadata } from "@nestjs/common";
import type { RouteAccess } from "../route-access.js";
import { ACCESS_METADATA } from "./constants/access.js";

// Typed for methods only, so that it does not compile on a class.
export const Access = (access: RouteAccess): MethodDecorator =>
  SetMetadata(ACCESS_METADATA, access);
