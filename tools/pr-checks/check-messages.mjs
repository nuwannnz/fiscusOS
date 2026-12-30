import { spawnSync } from "node:child_process";
import { ROOT, VALID_EXAMPLE } from "./constants/pr-checks.mjs";
import { runGit } from "./helpers/run-git.mjs";

const [base, head] = process.argv.slice(2);

const commits = runGit([
  "log",
  "--no-merges",
  "-z",
  "--format=%B",
  `${base}..${head}`,
])
  .split("\0")
  .slice(0, -1);

const isValid = (message) =>
  spawnSync("pnpm", ["exec", "commitlint"], {
    cwd: ROOT,
    input: message,
    stdio: ["pipe", "inherit", "inherit"],
  }).status === 0;

// Mapping before testing checks every message, so all problems show at once.
const results = [process.env.PR_TITLE, ...commits].map(isValid);

if (results.includes(false)) {
  console.error(`Use Conventional Commits, for example: ${VALID_EXAMPLE}`);
  process.exitCode = 1;
}
