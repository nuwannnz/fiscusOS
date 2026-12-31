import type { NestExpressApplication } from "@nestjs/platform-express";
import type { PublicRoute } from "../constants/public-routes.js";
import { listRoutes, type RegisteredRoute } from "./list-routes.js";

const describeRouteProblem = (
  { name, access, isDirect }: RegisteredRoute,
  isListed: boolean,
): string | undefined => {
  if (isDirect) {
    return `${name}: is registered directly with Express, where access is not checked. Use a controller.`;
  }
  if (!access) {
    return `${name}: declares no access that is recognised. Add access to its description, or @Access(...) to its method.`;
  }
  if (access === "public" && !isListed) {
    return `${name}: is public, but is not in public-routes.ts. Make it need a permission, or ask the product owner to approve it.`;
  }
  return undefined;
};

export const findRouteProblems = (
  app: NestExpressApplication,
  publicRoutes: readonly PublicRoute[],
): string[] => {
  const routes = listRoutes(app);
  const listed = new Set(publicRoutes.map(({ route }) => route));
  const open = new Set(
    routes
      .filter(({ access, isDirect }) => !isDirect && access === "public")
      .map(({ name }) => name),
  );

  const routeProblems = routes
    .map((route) => describeRouteProblem(route, listed.has(route.name)))
    .filter((problem) => problem !== undefined);
  const listProblems = publicRoutes.flatMap(({ route, reason }) => [
    ...(open.has(route)
      ? []
      : [
          `${route}: is in public-routes.ts, but no such public route exists. Remove the entry or correct its name.`,
        ]),
    ...(reason.trim()
      ? []
      : [`${route}: has no reason in public-routes.ts. Say why it is public.`]),
  ]);

  return [...routeProblems, ...listProblems];
};
