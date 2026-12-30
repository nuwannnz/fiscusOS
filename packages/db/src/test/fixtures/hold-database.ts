import { startDatabase } from "../helpers/start-database.js";

const { connectionUri } = await startDatabase();
process.stdout.write(`${connectionUri}\n`);
// Stays alive until the test kills it.
setInterval(() => undefined, 60_000);
