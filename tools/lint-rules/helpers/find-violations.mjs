import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";

export const findViolations = async (code, filePath) => {
  const cwd = fileURLToPath(new URL("../../..", import.meta.url));
  const [result] = await new ESLint({ cwd }).lintText(code, { filePath });
  const fatal = result.messages.find((message) => message.fatal);
  if (fatal) throw new Error(`${filePath}: ${fatal.message}`);
  return result.messages
    .map((message) => message.ruleId)
    .filter((ruleId) => ruleId?.startsWith("fiscus-os/"));
};
