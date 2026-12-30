import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { RESTRICTED_SYNTAX } from "../constants/rule-ids.mjs";
import { writeGraph } from "./write-graph.mjs";

const sampleRoot = fileURLToPath(
  new URL("../samples/workspace", import.meta.url),
);
const overrideConfigFile = fileURLToPath(
  new URL("../../../eslint.config.mjs", import.meta.url),
);
let prepared = false;

// Nx reads both at load time, so this runs before ESLint loads the config.
const prepare = (graph) => {
  if (prepared) return;
  process.chdir(sampleRoot);
  const directory = mkdtempSync(join(tmpdir(), "nx-sample-"));
  process.env.NX_WORKSPACE_DATA_DIRECTORY = directory;
  if (graph) writeGraph(join(directory, "graph.json"));
  prepared = true;
};

export const lintSampleMessages = async (
  code,
  filePath,
  { graph = true } = {},
) => {
  prepare(graph);
  const eslint = new ESLint({ cwd: sampleRoot, overrideConfigFile });
  const [result] = await eslint.lintText(code, { filePath });
  const fatal = result.messages.find((message) => message.fatal);
  if (fatal) throw new Error(`${filePath}: ${fatal.message}`);
  return result.messages.filter(
    ({ ruleId }) =>
      ruleId?.startsWith("fiscus-os/") || ruleId === RESTRICTED_SYNTAX,
  );
};

export const lintSample = async (code, filePath, options) => {
  const messages = await lintSampleMessages(code, filePath, options);
  return messages.map((message) => message.ruleId);
};
