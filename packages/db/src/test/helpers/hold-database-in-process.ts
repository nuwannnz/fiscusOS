import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";

export const holdDatabaseInProcess = async (): Promise<{
  holder: ChildProcess;
  connectionUri: string;
}> => {
  const fixture = fileURLToPath(
    new URL("../../../dist/test/fixtures/hold-database.js", import.meta.url),
  );
  const holder = spawn(process.execPath, [fixture]);
  let errors = "";
  holder.stderr.on("data", (chunk) => (errors += chunk));
  let output = "";
  const connectionUri = await new Promise<string>((resolve, reject) => {
    holder.stdout.on("data", (chunk) => {
      output += chunk;
      const end = output.indexOf("\n");
      if (end >= 0) resolve(output.slice(0, end));
    });
    holder.on("error", reject);
    holder.on("close", () => reject(new Error(errors)));
  });
  return { holder, connectionUri };
};
