import {
  InvalidValueError,
  SessionToken,
} from "../../application/find-platform-session.js";
import { PLATFORM_SESSION_COOKIE } from "../constants/session-cookie.js";
import type { PlatformRequest } from "../platform-request.js";
import { readCookie } from "./read-cookie.js";

export const readSessionToken = ({
  headers,
}: PlatformRequest): SessionToken | undefined => {
  try {
    return SessionToken.from(
      readCookie(headers.cookie, PLATFORM_SESSION_COOKIE) ?? "",
    );
  } catch (error) {
    if (error instanceof InvalidValueError) return undefined;
    throw error;
  }
};
