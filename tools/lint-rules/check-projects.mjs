import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findProjectProblems } from "./helpers/find-project-problems.mjs";
import { writeGraph } from "./helpers/write-graph.mjs";

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

// Also caches the graph that the project-boundaries lint rule reads.
const directory = mkdtempSync(join(tmpdir(), "nx-projects-"));
try {
  const file = join(directory, "graph.json");
  writeGraph(file);
  const problems = Object.values(readJson(file).graph.nodes).flatMap(
    ({ data }) =>
      findProjectProblems({
        root: data.root,
        tags: data.tags ?? [],
        manifest: readJson(join(process.cwd(), data.root, "package.json")),
      }),
  );
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exitCode = 1;
} finally {
  rmSync(directory, { recursive: true, force: true });
}
