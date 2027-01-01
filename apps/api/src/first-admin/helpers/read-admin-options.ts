import { parseArgs } from "node:util";
import { USAGE } from "../constants/usage.js";

export const readAdminOptions = (args: string[]) => {
  try {
    const { values } = parseArgs({
      args,
      options: { name: { type: "string" }, email: { type: "string" } },
    });
    if (values.name && values.email) {
      return { name: values.name, email: values.email };
    }
  } catch {
    // Its message can repeat a password that was given by mistake.
  }
  throw new Error(USAGE);
};
