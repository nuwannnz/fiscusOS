import type { ApiFailure } from "../api-failure.js";

/** The `error` of a form field, if the API refused the value sent from it. */
export const fieldError = (failure: ApiFailure | undefined, name: string) => {
  const found = failure?.fields.find(({ field }) => field === `body.${name}`);
  return found && { error: found.message };
};
