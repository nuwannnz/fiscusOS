import { relative, sep } from "node:path";
import { findWorkspaceRoot } from "./find-workspace-root.mjs";

export const isInProject = (projects, filePath) => {
  const path = relative(findWorkspaceRoot(filePath), filePath)
    .split(sep)
    .join("/");
  return projects.some(({ data }) => path.startsWith(`${data.root}/`));
};
