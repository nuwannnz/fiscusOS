import type { RouteAccess } from "@fiscus-os/contracts";
import { readAccess } from "@fiscus-os/contracts/nest";
import type { NestExpressApplication } from "@nestjs/platform-express";

type Layer = {
  route?: {
    path: string;
    stack: { method?: string; handle: object }[];
  };
};

export type RegisteredRoute = {
  name: string;
  access: RouteAccess | undefined;
};

// NestJS copies the metadata of a method to the function it gives Express.
export const listRoutes = (app: NestExpressApplication): RegisteredRoute[] => {
  const { router }: { router: { stack: Layer[] } } = app
    .getHttpAdapter()
    .getInstance();
  return router.stack.flatMap(({ route }) =>
    (route?.stack ?? []).map(({ method, handle }) => ({
      name: `${method?.toUpperCase() ?? "ALL"} ${route?.path}`,
      access: readAccess(handle),
    })),
  );
};
