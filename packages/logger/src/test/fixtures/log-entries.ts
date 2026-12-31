import { once } from "node:events";
import { setImmediate } from "node:timers/promises";
import { logger } from "../../index.js";

logger.info("first");
// The test closes standard output before it ends standard input.
await once(process.stdin.resume(), "end");
logger.warn("second");
logger.error("third");
await setImmediate();
process.stderr.write("still running");
