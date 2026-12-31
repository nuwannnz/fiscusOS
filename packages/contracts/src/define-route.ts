import type { RouteDescription } from "./route-description.js";

export const defineRoute = <Route extends RouteDescription>(
  route: Route,
): Route => route;
