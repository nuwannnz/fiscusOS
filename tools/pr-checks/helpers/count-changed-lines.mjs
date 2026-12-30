import { runGit } from "./run-git.mjs";

const readChanges = (base, head) => {
  const tokens = runGit([
    "diff",
    "--numstat",
    "-z",
    "--find-renames",
    `${base}...${head}`,
  ]).split("\0");
  const changes = [];
  while (tokens.length > 1) {
    const [added, deleted, ...rest] = tokens.shift().split("\t");
    // A rename has no path here: the old and new paths follow as tokens.
    const path = rest.join("\t") || tokens.splice(0, 2)[1];
    // Git reports "-" for binary files.
    changes.push({
      path,
      lines: (Number(added) || 0) + (Number(deleted) || 0),
    });
  }
  return changes;
};

const findGenerated = (paths) => {
  const tokens = runGit(["check-attr", "-z", "--stdin", "linguist-generated"], {
    input: paths.map((path) => `${path}\0`).join(""),
  }).split("\0");
  const generated = new Set();
  for (let index = 0; index + 2 < tokens.length; index += 3) {
    if (["set", "true"].includes(tokens[index + 2])) {
      generated.add(tokens[index]);
    }
  }
  return generated;
};

export const countChangedLines = (base, head) => {
  const changes = readChanges(base, head);
  const generated = findGenerated(changes.map(({ path }) => path));
  return changes
    .filter(({ path }) => !generated.has(path))
    .reduce((total, { lines }) => total + lines, 0);
};
