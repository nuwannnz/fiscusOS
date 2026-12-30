import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const writeGraph = (file) => {
  execFileSync(
    fileURLToPath(new URL("../../../node_modules/.bin/nx", import.meta.url)),
    ["graph", `--file=${file}`],
    {
      env: { ...process.env, NX_DAEMON: "false" },
      stdio: ["ignore", "ignore", "inherit"],
    },
  );
};
