// Only the innermost cause: outer errors can carry the query and its values.
export const runCommand = async (
  name: string,
  action: () => Promise<void>,
): Promise<void> => {
  try {
    await action();
  } catch (error) {
    let cause = error as Error & { code?: string };
    while (cause.cause instanceof Error) cause = cause.cause;
    console.error(`${name} failed: ${cause.message || cause.code}`);
    process.exitCode = 1;
  }
};
