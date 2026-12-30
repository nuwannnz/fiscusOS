import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

export const readComposeImage = async (): Promise<string> => {
  const composeFile = fileURLToPath(
    new URL("../../../../../compose.yaml", import.meta.url),
  );
  const { stdout } = await promisify(execFile)("docker", [
    "compose",
    "--file",
    composeFile,
    "config",
    "--format",
    "json",
  ]);
  return JSON.parse(stdout).services.postgres.image;
};
