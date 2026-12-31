import { createLogger } from "./helpers/create-logger.js";
import { openStandardOutput } from "./helpers/open-standard-output.js";
import type { Logger } from "./logger.js";

export { addLogContext, runWithLogContext } from "./log-context.js";
export type { LogFields, Logger } from "./logger.js";

export const logger: Logger = createLogger(openStandardOutput());
