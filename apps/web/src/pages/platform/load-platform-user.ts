import { platformSessionRoute, type RouteResult } from "@fiscus-os/contracts";
import { redirect } from "react-router";
import { ApiFailure } from "../../api/api-failure.js";
import { callApi } from "../../api/call-api.js";
import { PLATFORM_SIGN_IN } from "./constants/platform.js";

export type PlatformUser = RouteResult<typeof platformSessionRoute>["user"];

/** For the route around every page that needs a signed-in platform user. */
export const loadPlatformUser = async (): Promise<PlatformUser> => {
  try {
    return (await callApi(platformSessionRoute)).user;
  } catch (error) {
    if (error instanceof ApiFailure && error.code === "not_signed_in") {
      throw redirect(PLATFORM_SIGN_IN);
    }
    throw error;
  }
};
