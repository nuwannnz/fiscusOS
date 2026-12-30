import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

// Not the working directory, so linting from a subfolder cannot skip the rule.
export const findWorkspaceRoot = (path) => {
  const directory = dirname(path);
  if (directory === path || existsSync(join(directory, "nx.json"))) {
    return directory;
  }
  return findWorkspaceRoot(directory);
};
