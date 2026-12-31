import { findPathProblems } from "./helpers/find-path-problems.js";
import { findRequestProblems } from "./helpers/find-request-problems.js";
import { findResponseProblems } from "./helpers/find-response-problems.js";
import type { RouteDescription } from "./route-description.js";

export const defineRoute = <Route extends RouteDescription>(
  route: Route,
): Route => {
  const response = findResponseProblems(route);
  const problems = [
    ...findPathProblems(route),
    ...findRequestProblems(route),
    ...(response.length > 0 ? [`the response ${response.join(", ")}`] : []),
  ];
  if (problems.length > 0) {
    throw new Error(`${route.method} ${route.path}: ${problems.join("; ")}`);
  }
  return route;
};
