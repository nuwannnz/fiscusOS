import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import {
  appendFile,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  DEVELOP,
  MAIN,
  MANIFEST_PATTERN,
  ROOT,
  UNRELEASED_VERSION,
} from "../constants/release.mjs";

const createEnvironment = () => ({
  ...Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith("NX_")),
  ),
  NX_DAEMON: "false",
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
});

// Copies the working tree, so that uncommitted work is tested too.
const copyWorkspace = async (path) => {
  const files = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: ROOT, encoding: "utf8" },
  )
    .split("\0")
    .filter((file) => file && existsSync(join(ROOT, file)));
  for (const file of files) {
    await mkdir(dirname(join(path, file)), { recursive: true });
    await cp(join(ROOT, file), join(path, file), { verbatimSymlinks: true });
  }
  return files;
};

export const createReleaseRepository = async (context) => {
  const folder = await mkdtemp(join(tmpdir(), "release-"));
  context.after(() => rm(folder, { recursive: true, force: true }));
  const path = join(folder, "workspace");
  const origin = join(folder, "origin.git");
  const env = createEnvironment();
  const gitIn = (cwd, args) =>
    execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();
  const git = (...args) => gitIn(path, args);
  const read = (file) => readFile(join(path, file), "utf8");

  const files = await copyWorkspace(path);
  const manifests = files.filter((file) => MANIFEST_PATTERN.test(file));
  for (const file of manifests) {
    const manifest = JSON.parse(await read(file));
    manifest.version = UNRELEASED_VERSION;
    await writeFile(join(path, file), `${JSON.stringify(manifest, null, 2)}\n`);
  }
  await rm(join(path, "CHANGELOG.md"), { force: true });
  await symlink(join(ROOT, "node_modules"), join(path, "node_modules"));

  gitIn(folder, ["init", "--quiet", "--bare", origin]);
  git("init", "--quiet", `--initial-branch=${DEVELOP}`);
  // `.gitignore` names a folder, which does not match the symlink.
  await appendFile(join(path, ".git/info/exclude"), "node_modules\n");
  git("remote", "add", "origin", origin);

  const commit = async (message) => {
    await appendFile(join(path, "history.txt"), `${message}\n`);
    git("add", "--all");
    git("commit", "--quiet", "-m", message);
    return git("rev-parse", "HEAD");
  };
  const push = (branch = DEVELOP) => git("push", "--quiet", "origin", branch);
  const run = (script) =>
    spawnSync(process.execPath, [`tools/release/${script}.mjs`], {
      cwd: path,
      env,
      encoding: "utf8",
    });
  const readVersions = async () =>
    Object.fromEntries(
      await Promise.all(
        manifests.map(async (file) => [
          file,
          JSON.parse(await read(file)).version,
        ]),
      ),
    );
  const mergeRelease = (branch) => {
    git("switch", "--quiet", DEVELOP);
    git("merge", "--quiet", "--squash", branch);
    git("commit", "--quiet", "-m", "chore(release): merge the release (#1)");
    push(DEVELOP);
    git("switch", "--quiet", MAIN);
    git("merge", "--quiet", "--no-ff", "-m", "Merge develop", DEVELOP);
    push(MAIN);
  };

  await commit("chore: initial commit");
  git("branch", MAIN);
  push(DEVELOP);
  push(MAIN);
  return {
    path,
    git,
    originGit: (...args) => gitIn(origin, args),
    read,
    commit,
    push,
    run,
    readVersions,
    mergeRelease,
  };
};
