import { ApiError } from "@fiscus-os/contracts/nest";
import { InvalidValueError } from "../../application/find-platform-session.js";
import { OneTimeSecret } from "../../application/reset-platform-password.js";

/** The secret of an emailed link. */
export const readSecret = (text: string): OneTimeSecret => {
  try {
    return OneTimeSecret.from(text);
  } catch (error) {
    // Part of the link is missing, and only a new one helps.
    if (error instanceof InvalidValueError)
      throw new ApiError("link_not_valid");
    throw error;
  }
};
