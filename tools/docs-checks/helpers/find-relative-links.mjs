import { LINK_TARGETS, NOT_A_FILE } from "../constants/docs-checks.mjs";

export const findRelativeLinks = (markdown) =>
  LINK_TARGETS.flatMap((pattern) =>
    Array.from(markdown.matchAll(pattern), ([, target]) => target),
  )
    .filter((target) => !NOT_A_FILE.test(target))
    .map((target) => target.split("#")[0]);
