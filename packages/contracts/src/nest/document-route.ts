import { applyDecorators } from "@nestjs/common";
import { PARAMTYPES_METADATA } from "@nestjs/common/internal";
import {
  ApiDefaultResponse,
  ApiIncludeEndpoint,
  ApiResponse,
} from "@nestjs/swagger";
import { errorFormat } from "../error-format.js";
import type { RouteDescription } from "../route-description.js";

// NestJS leaves out the inputs of a method with no recorded argument types,
// which this repository's compiler does not record.
const recordArgumentTypes = (target: object, key: string | symbol) =>
  Reflect.defineMetadata(PARAMTYPES_METADATA, [Object], target, key);

export const documentRoute = ({ response }: RouteDescription) =>
  applyDecorators(
    ApiIncludeEndpoint(),
    ApiResponse(
      response ? { status: 200, standardSchema: response } : { status: 204 },
    ),
    ApiDefaultResponse({ standardSchema: errorFormat }),
    recordArgumentTypes,
  );
