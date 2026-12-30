import {
  APP_KINDS,
  MODULE_KIND,
  PACKAGE_KINDS,
  RUNTIME_DEPENDENCY_FIELDS,
  SCOPE,
} from "../constants/boundaries.mjs";

const findExpectedTags = (root) => {
  const [parent, folder, ...rest] = root.split("/");
  if (parent === "apps" && rest.length === 0 && APP_KINDS.includes(folder)) {
    return [`type:${folder}`];
  }
  if (parent !== "packages") return undefined;
  if (rest.length === 0 && PACKAGE_KINDS.includes(folder)) {
    return [`type:${folder}`];
  }
  const [name, ...deeper] = rest;
  const isModule =
    folder === "modules" &&
    name !== undefined &&
    deeper.length === 0 &&
    ![...PACKAGE_KINDS, ...APP_KINDS].includes(name);
  return isModule ? [`type:${MODULE_KIND}`, `module:${name}`] : undefined;
};

export const findProjectProblems = ({ root, tags, manifest }) => {
  const expected = findExpectedTags(root);
  if (!expected) return [`${root}: not a known project location`];
  const problems = [];
  const actual = tags.filter((tag) => /^(type|module):/.test(tag));
  if (String(actual.toSorted()) !== String(expected.toSorted())) {
    problems.push(`${root}: nx.tags must be exactly ${expected.join(", ")}`);
  }
  const name = `${SCOPE}${root.split("/").at(-1)}`;
  if (manifest.name !== name) {
    problems.push(`${root}: the package name must be ${name}`);
  }
  if (root === "packages/core") {
    for (const field of RUNTIME_DEPENDENCY_FIELDS) {
      if (Object.keys(manifest[field] ?? {}).length > 0) {
        problems.push(`${root}: core has no runtime ${field}`);
      }
    }
  }
  return problems;
};
