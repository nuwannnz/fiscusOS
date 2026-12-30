import { describeError } from "./describe-error.js";

export const runCommand = async (
  name: string,
  action: () => Promise<void>,
): Promise<void> => {
  try {
    await action();
  } catch (error) {
    console.error(`${name} failed: ${describeError(error)}`);
    process.exitCode = 1;
  }
};
