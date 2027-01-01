import { parseArgs } from "node:util";

/** Reads options that are all needed, and refuses anything else. */
export const readOptions = <Name extends string>(
  args: string[],
  names: readonly Name[],
  usage: string,
): Record<Name, string> => {
  try {
    const { values } = parseArgs({
      args,
      options: Object.fromEntries(
        names.map((name) => [name, { type: "string" as const }]),
      ),
    });
    if (names.every((name) => values[name])) {
      return values as Record<Name, string>;
    }
  } catch {
    // Its message can repeat a password that was given by mistake.
  }
  throw new Error(usage);
};
