import { DEVELOP } from "./constants/release.mjs";
import { assertReady } from "./helpers/assert-ready.mjs";
import { describeNothing } from "./helpers/describe-nothing.mjs";
import { planRelease } from "./helpers/plan-release.mjs";
import { runCommand } from "./helpers/run-command.mjs";
import { runGit } from "./helpers/run-git.mjs";
import { writeRelease } from "./helpers/write-release.mjs";

await runCommand(async () => {
  assertReady(DEVELOP);
  const plan = planRelease();
  if (!plan.version) {
    console.log(describeNothing(plan.previousTag));
    return;
  }
  const branch = `release/v${plan.version}`;
  // Git refuses an existing branch before anything is written.
  runGit(["switch", "--create", branch]);
  await writeRelease(plan, { dryRun: false });
  runGit(["add", "--all"]);
  runGit(["commit", "-m", `chore(release): prepare v${plan.version}`]);
  console.log(`Next, push ${branch} and open a PR to develop.`);
});
