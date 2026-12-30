import { TAG_PATTERN } from "../constants/release.mjs";
import { nextVersion } from "./next-version.mjs";
import { parseCommit } from "./parse-commit.mjs";
import { runGit } from "./run-git.mjs";

// The tag is on `main`, so it need not be reachable from `HEAD`.
const findPreviousTag = () =>
  runGit(["tag", "--list", "v*", "--sort=-version:refname"])
    .split("\n")
    .find((tag) => TAG_PATTERN.test(tag));

export const planRelease = () => {
  const previousTag = findPreviousTag();
  const commits = runGit([
    "log",
    "-z",
    "--format=%B",
    previousTag ? `${previousTag}..HEAD` : "HEAD",
  ])
    .split("\0")
    .filter(Boolean);
  const breakingTypes = commits
    .map(parseCommit)
    .filter(({ breaking }) => breaking)
    .map(({ type }) => type);
  return {
    previousTag,
    version: nextVersion(previousTag?.slice(1), commits),
    breakingTypes: [...new Set(breakingTypes)],
  };
};
