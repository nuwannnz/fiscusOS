import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { DOCKER_NOT_RUNNING } from "./constants/docker.js";

export const setup = async (): Promise<void> => {
  try {
    await promisify(execFile)("docker", ["version"]);
  } catch (error) {
    throw new Error(DOCKER_NOT_RUNNING, { cause: error });
  }
};
