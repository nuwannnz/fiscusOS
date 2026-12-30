import { PRIVATE_TAG } from "../constants/sample-tags.mjs";
import { findProjectProblems } from "./find-project-problems.mjs";

export const findProblemsFor = (root, tags, manifest = {}) =>
  findProjectProblems({
    root,
    tags: [PRIVATE_TAG, ...tags],
    manifest: { name: `@fiscus-os/${root.split("/").at(-1)}`, ...manifest },
  });
