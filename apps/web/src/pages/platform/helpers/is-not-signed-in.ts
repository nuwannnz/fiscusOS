import { ApiFailure } from "../../../api/api-failure.js";

export const isNotSignedIn = (error: unknown): boolean =>
  error instanceof ApiFailure && error.code === "not_signed_in";
