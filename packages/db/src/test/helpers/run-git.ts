import { execFile } from "node:child_process";
import { promisify } from "node:util";

export const runGit = async (
  folder: string,
  args: string[],
): Promise<string> => {
  const { stdout } = await promisify(execFile)("git", args, { cwd: folder });
  return stdout.trim();
};
