import { readFile } from "node:fs/promises";
import { runCommand } from "./helpers/run-command.mjs";
import { runGit } from "./helpers/run-git.mjs";

await runCommand(async () => {
  const { version } = JSON.parse(await readFile("package.json", "utf8"));
  const tag = `v${version}`;
  runGit(["tag", "--annotate", tag, "--message", tag]);
  console.log(`Created ${tag}. To publish it, run: git push origin ${tag}`);
});
