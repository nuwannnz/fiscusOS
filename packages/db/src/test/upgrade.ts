import { runCommand } from "../helpers/run-command.js";
import { checkUpgrade } from "./check-upgrade.js";

await runCommand("test:upgrade", async () => {
  console.log(await checkUpgrade({ folder: process.cwd() }));
});
