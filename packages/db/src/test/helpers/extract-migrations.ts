import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import { MIGRATIONS_PATH } from "../constants/upgrade.js";
import { runGit } from "./run-git.js";

// An archive, so that the checkout is never touched.
export const extractMigrations = async (
  root: string,
  tag: string,
  target: string,
): Promise<string | undefined> => {
  if (!(await runGit(root, ["ls-tree", tag, MIGRATIONS_PATH]))) return;
  const archive = join(target, "release.tar");
  await runGit(root, ["archive", `--output=${archive}`, tag, MIGRATIONS_PATH]);
  await promisify(execFile)("tar", ["-xf", archive, "-C", target]);
  return join(target, MIGRATIONS_PATH);
};
