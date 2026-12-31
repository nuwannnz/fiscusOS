import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
// pnpm's own commands, which are not in package.json.
export const PNPM_BUILT_INS = ["install", "exec"];
export const LINKED_DOCUMENTS = ["README.md", "AGENTS.md"];
// The word after `pnpm` where it starts a command.
export const PNPM_COMMAND =
  /(?:^[ \t]*|`|&& |\b[A-Z_]+=\S* )pnpm (?:--filter \S+ )?([^\s`]+)/gm;
// Inline links and images, then reference definitions.
export const LINK_TARGETS = [
  /\]\(\s*<?([^)\s>]+)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g,
  /^ {0,3}\[[^\]]+\]:\s*<?([^\s>]+)>?/gm,
];
// A scheme, a host or a heading in the same file.
export const NOT_A_FILE = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;
