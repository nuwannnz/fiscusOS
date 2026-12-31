// Only the innermost cause: outer errors can carry the query and its values.
export const describeError = (error: unknown): string | undefined => {
  let cause = error as Error & { code?: string };
  while (cause.cause instanceof Error) cause = cause.cause;
  return cause.message || cause.code;
};
