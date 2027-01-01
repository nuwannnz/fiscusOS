/** Codes only, because the message of a mail server can name the receiver. */
export const describeMailFailure = (error: unknown) => {
  if (!(error instanceof Error)) return {};
  const { code, responseCode } = error as Error & {
    code?: unknown;
    responseCode?: unknown;
  };
  return {
    ...(typeof code === "string" && { failure: code }),
    ...(typeof responseCode === "number" && { smtpStatus: responseCode }),
  };
};
