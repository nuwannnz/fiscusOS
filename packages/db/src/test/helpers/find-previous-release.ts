import { RELEASE_TAG_PATTERN } from "../constants/upgrade.js";
import { runGit } from "./run-git.js";

export const findPreviousRelease = async (
  root: string,
): Promise<string | undefined> => {
  // Checked first, because a shallow clone may hold only some of the tags.
  const shallow = await runGit(root, ["rev-parse", "--is-shallow-repository"]);
  if (shallow === "true") {
    throw new Error(
      "This clone does not have the full history, so the previous release is unknown. Run: git fetch --unshallow --tags",
    );
  }
  // All tags, because the release tag is on `main`, not in this history.
  const tags = await runGit(root, [
    "tag",
    "--list",
    "v*",
    "--sort=-version:refname",
  ]);
  return tags.split("\n").find((tag) => RELEASE_TAG_PATTERN.test(tag));
};
