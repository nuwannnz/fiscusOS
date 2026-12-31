import { ApiError } from "@fiscus-os/contracts/nest";
import { HttpException } from "@nestjs/common";
import { CODE_BY_STATUS } from "./constants/code-by-status.js";

export const toApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) return error;
  // An error that only looks like an HTTP one is not the caller's mistake.
  if (!(error instanceof HttpException)) return new ApiError("internal_error");
  const status = error.getStatus();
  const code = CODE_BY_STATUS.get(status);
  if (code) return new ApiError(code);
  return status >= 400 && status < 500
    ? new ApiError("invalid_request", [])
    : new ApiError("internal_error");
};
