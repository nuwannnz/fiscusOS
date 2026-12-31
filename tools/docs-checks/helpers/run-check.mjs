import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { ROOT } from "../constants/docs-checks.mjs";

export const runCheck = async (context, script, files) => {
  const path = await mkdtemp(join(tmpdir(), "docs-checks-"));
  context.after(() => rm(path, { recursive: true, force: true }));
  for (const [file, content] of Object.entries(files)) {
    await mkdir(dirname(join(path, file)), { recursive: true });
    await writeFile(join(path, file), content);
  }
  return spawnSync(
    process.execPath,
    [join(ROOT, "tools/docs-checks", script)],
    { cwd: path, encoding: "utf8" },
  );
};
