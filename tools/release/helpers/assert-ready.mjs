import { runGit } from "./run-git.mjs";

export const assertReady = (branch) => {
  if (runGit(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error(
      "There are uncommitted changes. Commit or remove them, then try again.",
    );
  }
  if (runGit(["branch", "--show-current"]) !== branch) {
    throw new Error(`Switch to ${branch}, then try again.`);
  }
  const remoteBranch = `refs/remotes/origin/${branch}`;
  try {
    runGit([
      "fetch",
      "--quiet",
      "--tags",
      "origin",
      `+refs/heads/${branch}:${remoteBranch}`,
    ]);
  } catch (error) {
    throw new Error(
      `Could not fetch ${branch} from GitHub. Fix this, then try again.\n${error.message}`,
      { cause: error },
    );
  }
  if (runGit(["rev-parse", "HEAD"]) !== runGit(["rev-parse", remoteBranch])) {
    throw new Error(
      `${branch} does not match GitHub. Pull or push until it does, then try again.`,
    );
  }
};
