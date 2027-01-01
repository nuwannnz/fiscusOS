import { ApiError } from "@fiscus-os/contracts/nest";
import {
  type CheckPlatformPassword,
  NetworkAddress,
  Password,
} from "../../application/check-platform-password.js";
import type { CheckedPassword } from "../../application/platform-passwords.js";
import type { PlatformRequest } from "../platform-request.js";
import { sessionOf } from "./session-of.js";

/** Before a sensitive action, because a session can be stolen or left open. */
export const confirmPassword = async (
  checkPassword: CheckPlatformPassword,
  request: PlatformRequest,
  text: string,
): Promise<CheckedPassword> => {
  const result = await checkPassword.execute(
    sessionOf(request).user.email,
    Password.from(text),
    NetworkAddress.from(request.ip ?? ""),
  );
  if (result === "too_soon") throw new ApiError("too_many_attempts");
  if (result === "failed") throw new ApiError("wrong_password");
  return result;
};
