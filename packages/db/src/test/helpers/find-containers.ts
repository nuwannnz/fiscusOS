import { execFile } from "node:child_process";
import { promisify } from "node:util";

export const findContainers = async (
  connectionUri: string,
): Promise<string[]> => {
  const { port } = new URL(connectionUri);
  const { stdout } = await promisify(execFile)("docker", [
    "ps",
    "--all",
    "--quiet",
    "--filter",
    `publish=${port}`,
  ]);
  return stdout.split("\n").filter(Boolean);
};
