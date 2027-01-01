import { platformSessionRoute, type RouteResult } from "@fiscus-os/contracts";
import { redirect, type ShouldRevalidateFunctionArgs } from "react-router";
import { ApiFailure } from "../../api/api-failure.js";
import { callApi } from "../../api/call-api.js";
import { PLATFORM_SIGN_IN } from "./constants/platform.js";
import { isNotSignedIn } from "./helpers/is-not-signed-in.js";

export type PlatformUser = RouteResult<typeof platformSessionRoute>["user"];

/** For the route around every page that needs a signed-in platform user. */
export const loadPlatformUser = async (): Promise<PlatformUser> => {
  try {
    return (await callApi(platformSessionRoute)).user;
  } catch (error) {
    if (isNotSignedIn(error)) throw redirect(PLATFORM_SIGN_IN);
    throw error;
  }
};

/**
 * For every loader of a platform page. If loading again failed too, it would
 * replace the page, and lose its form.
 */
export const keepPageAfterFailure = ({
  actionResult,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) =>
  defaultShouldRevalidate && !(actionResult instanceof ApiFailure);
