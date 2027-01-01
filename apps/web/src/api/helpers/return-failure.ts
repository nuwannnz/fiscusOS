import { ApiFailure } from "../api-failure.js";

/** For an action: the form shows the failure, and keeps what was typed. */
export const returnFailure = async <Result>(
  work: () => Promise<Result>,
): Promise<Result | ApiFailure> => {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ApiFailure) return error;
    throw error;
  }
};
