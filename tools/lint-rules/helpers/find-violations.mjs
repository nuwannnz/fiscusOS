import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { PROJECT_BOUNDARIES } from "../constants/rule-ids.mjs";

export const findViolations = async (code, filePath) => {
  const cwd = fileURLToPath(new URL("../../..", import.meta.url));
  // Needs an Nx graph, so it is tested against the sample workspace instead.
  const overrideConfig = { rules: { [PROJECT_BOUNDARIES]: "off" } };
  const eslint = new ESLint({ cwd, overrideConfig });
  const [result] = await eslint.lintText(code, { filePath });
  const fatal = result.messages.find((message) => message.fatal);
  if (fatal) throw new Error(`${filePath}: ${fatal.message}`);
  return result.messages
    .map((message) => message.ruleId)
    .filter((ruleId) => ruleId?.startsWith("fiscus-os/"));
};
