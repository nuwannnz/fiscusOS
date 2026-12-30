import { FIRST_VERSION } from "../constants/release.mjs";
import { parseCommit } from "./parse-commit.mjs";

export const nextVersion = (previousVersion, commits) => {
  const changes = commits.map(parseCommit);
  const breaking = changes.some((change) => change.breaking);
  const feature = changes.some(({ type }) => type === "feat");
  const fix = changes.some(({ type }) => type === "fix");
  if (!breaking && !feature && !fix) {
    return null;
  }
  if (!previousVersion) {
    return FIRST_VERSION;
  }
  const [major, minor, patch] = previousVersion.split(".").map(Number);
  if (breaking && major > 0) {
    return `${major + 1}.0.0`;
  }
  return breaking || feature
    ? `${major}.${minor + 1}.0`
    : `${major}.${minor}.${patch + 1}`;
};
