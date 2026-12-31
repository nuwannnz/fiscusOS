import { PATH_NAME, PATH_PREFIX } from "../constants/route.js";
import type { RouteDescription } from "../route-description.js";

export function findPathProblems({
  path,
  parameters,
}: RouteDescription): string[] {
  const names = Array.from(path.matchAll(PATH_NAME), (match) => match[1]);
  const described = Object.keys(parameters?.shape ?? {});
  // A repeated name makes the lists differ, as keys cannot repeat.
  const matches =
    JSON.stringify(names.sort()) === JSON.stringify(described.sort());
  return [
    !path.startsWith(PATH_PREFIX) &&
      `the path does not start with ${PATH_PREFIX}`,
    !matches && "the path names differ from the parameters",
  ].filter((problem) => problem !== false);
}
