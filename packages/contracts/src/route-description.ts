import type { z } from "zod";
import type { RouteAccess } from "./route-access.js";

export type RouteDescription = {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  access: RouteAccess;
  parameters?: z.ZodObject;
  query?: z.ZodObject;
  body?: z.ZodType;
  response?: z.ZodType;
};

type RequestPart = "parameters" | "query" | "body";

export type RouteRequest<Route extends RouteDescription> = {
  [Part in keyof Route & RequestPart]: Route[Part] extends z.ZodType
    ? z.input<Route[Part]>
    : never;
};

export type RouteInputs<Route extends RouteDescription> = {
  [Part in keyof Route & RequestPart]: Route[Part] extends z.ZodType
    ? z.output<Route[Part]>
    : never;
};

export type RouteResult<Route extends RouteDescription> = Route extends {
  response: infer Response extends z.ZodType;
}
  ? z.output<Response>
  : undefined;
