import type { RouteAccess } from "@fiscus-os/contracts";
import { readAccess } from "@fiscus-os/contracts/nest";
import { PATH_METADATA } from "@nestjs/common/internal";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { MOUNTED_APPLICATION } from "../constants/express.js";

type Layer = {
  name: string;
  handle: object;
  route?: {
    path: string;
    stack: { method?: string; handle: object }[];
  };
};

export type RegisteredRoute = {
  name: string;
  access: RouteAccess | undefined;
  isDirect: boolean;
};

// Express keeps the path of a router or an application to itself.
const nameMounted = ({ name, handle }: Layer): string | undefined => {
  const isMounted = name === MOUNTED_APPLICATION || "handle" in handle;
  if (!isMounted) return undefined;
  return "stack" in handle ? "an Express router" : "an Express application";
};

const listLayer = (layer: Layer): RegisteredRoute[] => {
  const { route } = layer;
  if (route) {
    // NestJS copies a method's metadata to the function it gives Express.
    return route.stack.map(({ method, handle }) => ({
      name: `${method?.toUpperCase() ?? "ALL"} ${route.path}`,
      access: readAccess(handle),
      isDirect: !Reflect.hasMetadata(PATH_METADATA, handle),
    }));
  }
  const name = nameMounted(layer);
  return name ? [{ name, access: undefined, isDirect: true }] : [];
};

export const listRoutes = (app: NestExpressApplication): RegisteredRoute[] => {
  const { router }: { router: { stack: Layer[] } } = app
    .getHttpAdapter()
    .getInstance();
  return router.stack.flatMap(listLayer);
};
