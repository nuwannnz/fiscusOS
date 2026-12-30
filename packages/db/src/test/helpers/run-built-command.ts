import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const runBuiltCommand = (
  file: string,
  environment: NodeJS.ProcessEnv,
) => {
  const path = new URL(`../../../dist/${file}`, import.meta.url);
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [fileURLToPath(path)],
    { env: environment, encoding: "utf8" },
  );
  return { status, output: `${stdout}${stderr}` };
};
