import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { findContainers } from "./find-containers.js";

export const findContainerImage = async (
  connectionUri: string,
): Promise<string> => {
  const [container = ""] = await findContainers(connectionUri);
  const { stdout } = await promisify(execFile)("docker", [
    "inspect",
    "--format",
    "{{.Config.Image}}",
    container,
  ]);
  return stdout.trim();
};
