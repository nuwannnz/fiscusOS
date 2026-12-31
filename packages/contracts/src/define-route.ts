import { findResponseProblems } from "./helpers/find-response-problems.js";
import type { RouteDescription } from "./route-description.js";

export const defineRoute = <Route extends RouteDescription>(
  route: Route,
): Route => {
  const problems = findResponseProblems(route);
  if (problems.length > 0) {
    throw new Error(
      `${route.method} ${route.path}: the response ${problems.join(", ")}`,
    );
  }
  return route;
};
