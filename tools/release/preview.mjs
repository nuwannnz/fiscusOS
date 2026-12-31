import { describeNothing } from "./helpers/describe-nothing.mjs";
import { planRelease } from "./helpers/plan-release.mjs";
import { runCommand } from "./helpers/run-command.mjs";
import { writeRelease } from "./helpers/write-release.mjs";

await runCommand(async () => {
  const plan = planRelease();
  if (!plan.version) {
    console.log(describeNothing(plan.previousTag));
    return;
  }
  await writeRelease(plan, { dryRun: true });
  console.log(`The next release is v${plan.version}. Nothing was changed.`);
});
