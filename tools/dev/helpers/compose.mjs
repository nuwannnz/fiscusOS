import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { promisify } from "node:util";
import {
  DEADLINE_MILLISECONDS,
  HEALTHY_MESSAGE,
  ROOT,
} from "../constants/dev-environment.mjs";
import { findFreePort } from "./find-free-port.mjs";

export async function testEnvironment(project) {
  return {
    ...process.env,
    COMPOSE_PROJECT_NAME: project,
    API_PORT: await findFreePort(),
    WEB_PORT: await findFreePort(),
    POSTGRES_PORT: await findFreePort(),
    MAIL_PORT: await findFreePort(),
  };
}

export async function run(env, command, ...args) {
  const options = { cwd: ROOT, env, timeout: DEADLINE_MILLISECONDS };
  const { stdout } = await promisify(execFile)(command, args, options);
  return stdout;
}

export function compose(env, ...args) {
  return run(env, "docker", "compose", ...args);
}

export async function stopDev(dev) {
  if (!dev || dev.exitCode !== null || dev.signalCode !== null) return;
  const exited = once(dev, "exit");
  process.kill(-dev.pid, "SIGINT");
  await exited;
}

export function startDev(env) {
  // Its own process group, so that stopping reaches Compose too.
  const dev = spawn("pnpm", ["dev"], { cwd: ROOT, env, detached: true });
  let output = "";
  return new Promise((resolve, reject) => {
    const deadline = setTimeout(async () => {
      await stopDev(dev);
      reject(new Error(`pnpm dev was not healthy in time:\n${output}`));
    }, DEADLINE_MILLISECONDS);
    const read = (chunk) => {
      output += chunk;
      if (!output.includes(`\n${HEALTHY_MESSAGE}`)) return;
      clearTimeout(deadline);
      resolve({ process: dev, output });
    };
    dev.stdout.on("data", read);
    dev.stderr.on("data", read);
    dev.on("close", (code) => {
      clearTimeout(deadline);
      reject(new Error(`pnpm dev exited with code ${code}:\n${output}`));
    });
  });
}
