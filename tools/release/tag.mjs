import { readFile } from "node:fs/promises";
import { MAIN, UNRELEASED_VERSION } from "./constants/release.mjs";
import { assertReady } from "./helpers/assert-ready.mjs";
import { runCommand } from "./helpers/run-command.mjs";
import { runGit } from "./helpers/run-git.mjs";

await runCommand(async () => {
  assertReady(MAIN);
  const { version } = JSON.parse(await readFile("package.json", "utf8"));
  const tag = `v${version}`;
  if (version === UNRELEASED_VERSION || runGit(["tag", "--list", tag])) {
    throw new Error(
      `The version on ${MAIN} is ${tag}. No new release was merged.`,
    );
  }
  runGit(["tag", "--annotate", tag, "--message", tag]);
  console.log(`Created ${tag}. To publish it, run: git push origin ${tag}`);
});
