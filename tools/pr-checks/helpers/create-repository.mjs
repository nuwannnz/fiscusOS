import { execFileSync, spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { ROOT } from "../constants/pr-checks.mjs";

export const createRepository = async (context) => {
  const path = await mkdtemp(join(tmpdir(), "pr-checks-"));
  context.after(() => rm(path, { recursive: true, force: true }));
  const env = {
    ...process.env,
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "Test",
    GIT_AUTHOR_EMAIL: "test@example.com",
    GIT_COMMITTER_NAME: "Test",
    GIT_COMMITTER_EMAIL: "test@example.com",
  };
  const git = (...args) =>
    execFileSync("git", args, { cwd: path, env, encoding: "utf8" }).trim();
  const write = async (file, content) => {
    await mkdir(dirname(join(path, file)), { recursive: true });
    await writeFile(join(path, file), content);
  };
  const commit = (message = "chore: change files") => {
    git("add", "--all");
    git(
      "commit",
      "--quiet",
      "--allow-empty",
      "--allow-empty-message",
      "-m",
      message,
    );
    return git("rev-parse", "HEAD");
  };
  const run = (script, args, variables = {}) =>
    spawnSync(process.execPath, [script, ...args], {
      cwd: path,
      env: { ...env, ...variables },
      encoding: "utf8",
    });

  git("init", "--quiet", "--initial-branch=main");
  await copyFile(join(ROOT, ".gitattributes"), join(path, ".gitattributes"));
  return { path, git, write, commit, run };
};
