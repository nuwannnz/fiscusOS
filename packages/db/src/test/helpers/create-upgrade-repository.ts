import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  ISOLATED_GIT_SETTINGS,
  MIGRATIONS_PATH,
} from "../constants/upgrade.js";
import { type Migration, writeMigrations } from "./write-migrations.js";

export const createUpgradeRepository = async () => {
  const parent = await mkdtemp(join(tmpdir(), "fiscus-upgrade-test-"));
  const path = join(parent, "repository");
  const env = { ...process.env, ...ISOLATED_GIT_SETTINGS };
  const gitIn = (cwd: string, ...args: string[]) =>
    execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();
  const git = (...args: string[]) => gitIn(path, ...args);
  gitIn(parent, "init", "--quiet", "--initial-branch=develop", path);

  const commit = () => {
    git("add", "--all");
    git("commit", "--quiet", "--allow-empty", "-m", "chore: change");
  };
  const commitMigrations = async (migrations: Migration[]) => {
    await writeMigrations(migrations, join(path, MIGRATIONS_PATH));
    commit();
  };
  // As in a real release, the tag is on `main` and not in `develop`'s history.
  const tagRelease = (tag: string) => {
    git("switch", "--quiet", "--force-create", "main");
    commit();
    git("tag", tag);
    git("switch", "--quiet", "develop");
  };
  const commitFile = async (name: string) => {
    await writeFile(join(path, name), name);
    commit();
  };
  const cloneShallow = () => {
    const clone = join(parent, "shallow");
    // Git ignores the depth for a plain path.
    const url = pathToFileURL(path).href;
    gitIn(parent, "clone", "--quiet", "--depth", "1", url, clone);
    return clone;
  };
  const snapshot = () => [
    git("status", "--porcelain"),
    git("rev-parse", "HEAD"),
    git("symbolic-ref", "HEAD"),
    git("for-each-ref"),
  ];
  const remove = () => rm(parent, { recursive: true, force: true });

  return {
    path,
    commitMigrations,
    commitFile,
    tagRelease,
    cloneShallow,
    snapshot,
    remove,
  };
};
